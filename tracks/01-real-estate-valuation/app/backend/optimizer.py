"""QIMA optimizer — Google OR-Tools CP-SAT, two real jobs:

1. optimal_comparables(): choose the best K comparables for a subject property
   minimizing total dissimilarity, subject to diversity constraints (max 2 per
   compound, at least 2 portals when available) so one developer's price list
   cannot dominate the evidence.
2. optimal_portfolio(): given a cash budget, pick the set of real listings
   maximizing model-estimated upside (fair value - cash price) subject to
   budget, unit-count, total-area and per-city diversification constraints.
   This is a knapsack with side constraints — exactly what CP-SAT is for;
   greedy-by-ratio is demonstrably suboptimal once diversification binds.
"""
from ortools.sat.python import cp_model

from .data import comp_distance, public_comp


def optimal_comparables(pool, area, bed, ptype, k=8, max_per_compound=2):
    cands = sorted(pool, key=lambda r: comp_distance(r, area, bed, ptype))[:60]
    k = min(k, len(cands))
    model = cp_model.CpModel()
    x = [model.NewBoolVar(f"x{i}") for i in range(len(cands))]
    model.Add(sum(x) == k)
    compounds = {}
    for i, c in enumerate(cands):
        compounds.setdefault(c["compound"], []).append(i)
    for idxs in compounds.values():
        if len(idxs) > max_per_compound:
            model.Add(sum(x[i] for i in idxs) <= max_per_compound)
    portals = {}
    for i, c in enumerate(cands):
        portals.setdefault(c["portal"], []).append(i)
    if len(portals) >= 2 and k >= 4:
        for idxs in portals.values():
            if len(idxs) >= 2:
                model.Add(sum(x[i] for i in idxs) >= 1)
    cost = [int(round(comp_distance(c, area, bed, ptype) * 1000)) for c in cands]
    model.Minimize(sum(cost[i] * x[i] for i in range(len(cands))))
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 5.0
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        chosen = cands[:k]
        return chosen, "fallback-greedy (CP-SAT infeasible under constraints)"
    chosen = [cands[i] for i in range(len(cands)) if solver.Value(x[i])]
    chosen.sort(key=lambda r: comp_distance(r, area, bed, ptype))
    return chosen, f"OR-Tools CP-SAT {solver.StatusName(status).lower()}"


def optimal_portfolio(listings, budget_egp, max_units=4, min_total_area=0,
                      max_per_city=2, city=None, ptype=None):
    """listings: rows enriched with fair_ppm (model) -> upside per listing."""
    # Too-good-to-be-true guardrail: listings priced below 50% of model fair
    # value are usually bait/stale/partial-share ads — exclude and count them
    # instead of letting the optimizer "win" on data errors.
    residential = {"Apartment", "Villa", "Townhouse", "Twin House", "Duplex",
                   "Penthouse", "Chalet", "Hotel Apartment", "Studio"}
    eligible = [r for r in listings
                if (city is None or r["city"] == city)
                and (r["ptype"] == ptype if ptype else r["ptype"] in residential)
                and r["price_cash"] <= budget_egp]
    pool = [r for r in eligible if r["ppm_cash"] >= 0.5 * r["fair_ppm"]]
    excluded_suspicious = len(eligible) - len(pool)
    pool.sort(key=lambda r: -(r["fair_ppm"] - r["ppm_cash"]) * r["area"])
    pool = pool[:120]
    if not pool:
        return dict(status="infeasible", reason="no listings within budget/filters",
                    selected=[], solver="OR-Tools CP-SAT")
    model = cp_model.CpModel()
    x = [model.NewBoolVar(f"x{i}") for i in range(len(pool))]
    price_k = [int(round(r["price_cash"] / 1000)) for r in pool]          # kEGP
    # Cap credited upside at 35% of cash cost per listing: beyond that the
    # gap is more likely model error / stale ad than real mispricing, so the
    # optimizer must not chase it. Raw upside is still reported per listing.
    upside_k = [int(round(min((r["fair_ppm"] - r["ppm_cash"]) * r["area"],
                               0.35 * r["price_cash"]) / 1000))
                for r in pool]                                            # kEGP
    model.Add(sum(price_k[i] * x[i] for i in range(len(pool)))
              <= int(budget_egp // 1000))
    model.Add(sum(x) >= 1)
    model.Add(sum(x) <= max_units)
    if min_total_area:
        model.Add(sum(int(r["area"]) * x[i] for i, r in enumerate(pool))
                  >= int(min_total_area))
    cities = {}
    for i, r in enumerate(pool):
        cities.setdefault(r["city"], []).append(i)
    for idxs in cities.values():
        if len(idxs) > max_per_city:
            model.Add(sum(x[i] for i in idxs) <= max_per_city)
    # maximize upside; tiny tie-break toward more area per pound
    model.Maximize(sum(upside_k[i] * 1000 * x[i] for i in range(len(pool)))
                   + sum(int(r["area"]) * x[i] for i, r in enumerate(pool)))
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        return dict(status="infeasible",
                    reason="constraints cannot be satisfied (budget/area/units)",
                    selected=[], solver="OR-Tools CP-SAT")
    sel = [pool[i] for i in range(len(pool)) if solver.Value(x[i])]
    total_cost = sum(r["price_cash"] for r in sel)
    total_fair = sum(r["fair_ppm"] * r["area"] for r in sel)
    return dict(
        status=solver.StatusName(status).lower(), solver="OR-Tools CP-SAT",
        budget_egp=budget_egp, total_cost_egp=round(total_cost),
        total_fair_value_egp=round(total_fair),
        total_upside_egp=round(total_fair - total_cost),
        upside_pct=round(100 * (total_fair - total_cost) / total_cost, 1)
        if total_cost else 0,
        total_area_sqm=round(sum(r["area"] for r in sel)),
        selected=[dict(**public_comp(r), fair_ppm=round(r["fair_ppm"]),
                       upside_egp=round((r["fair_ppm"] - r["ppm_cash"]) * r["area"]))
                  for r in sel],
        excluded_suspicious=excluded_suspicious,
        note="Upside is model-estimated vs asking prices, not a guaranteed return; "
             "credited upside per listing was capped at 35% of cost in the "
             "objective, and any gap above that must be verified with the seller. "
             f"{excluded_suspicious} too-good-to-be-true listings (<50% of fair "
             "value, likely bait/stale) were excluded before optimizing.")
