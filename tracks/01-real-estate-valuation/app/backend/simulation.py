"""Monte Carlo future-price simulation — real random paths, honest bands.

Each path: yearly nominal growth ~ Normal(growth_mean, volatility),
plus an EGP-depreciation shock year with given probability (adds shock_pct),
minus supply pressure. Inflation path ~ Normal(inflation, inflation_sd).
Outputs percentile bands per year, probability of beating inflation,
and sample paths for the animated UI. Seeded for reproducibility.
"""
import numpy as np


def monte_carlo(value_egp, years=5, runs=2000, growth_mean=0.12,
                volatility=0.07, inflation=0.13, inflation_sd=0.03,
                egp_shock_prob=0.15, egp_shock_pct=0.18,
                supply_pressure=0.0, seed=7):
    rng = np.random.default_rng(seed)
    growth = rng.normal(growth_mean - supply_pressure, volatility,
                        size=(runs, years))
    shocks = (rng.random((runs, years)) < egp_shock_prob) * egp_shock_pct
    growth = np.clip(growth + shocks, -0.25, 0.80)
    infl = np.clip(rng.normal(inflation, inflation_sd, size=(runs, years)),
                   0.0, 0.60)
    paths = value_egp * np.cumprod(1 + growth, axis=1)
    real_paths = paths / np.cumprod(1 + infl, axis=1)
    pct = lambda a, q: np.percentile(a, q, axis=0)
    years_out = []
    for yr in range(years):
        years_out.append(dict(
            year=yr + 1,
            p10_egp=round(float(pct(paths, 10)[yr])),
            p50_egp=round(float(pct(paths, 50)[yr])),
            p90_egp=round(float(pct(paths, 90)[yr])),
            p50_real_egp=round(float(pct(real_paths, 50)[yr])),
            prob_beat_inflation_pct=round(
                float(np.mean(real_paths[:, yr] > value_egp) * 100), 1)))
    sample_idx = rng.choice(runs, size=min(60, runs), replace=False)
    return dict(value_now_egp=round(value_egp), years=years, runs=runs,
                assumptions=dict(growth_mean=growth_mean, volatility=volatility,
                                 inflation=inflation, inflation_sd=inflation_sd,
                                 egp_shock_prob=egp_shock_prob,
                                 egp_shock_pct=egp_shock_pct,
                                 supply_pressure=supply_pressure, seed=seed),
                bands=years_out,
                sample_paths=[[round(float(v)) for v in paths[i]]
                              for i in sample_idx],
                note="Monte Carlo scenario simulation, not a guarantee. "
                     "Real = inflation-adjusted purchasing power.")
