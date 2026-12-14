#!/usr/bin/env python3
"""Honest analytics for Decision Compass — stdlib only.

Forecast accountability rule (MaFin zero-lookahead): a forecast for year t
uses ONLY observations with year < t (expanding window). Coefficients are
re-estimated inside each window. No future value ever enters a past forecast.
"""
import json, math
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

def load_rows(name):
    p = DATA_DIR / f"{name}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else []

def series(rows, code, country="EGY"):
    """Sorted [(year, value)] for one code/country."""
    return sorted((r["year"], r["value"]) for r in rows
                  if r["code"] == code and r["country"] == country)

def catalogue():
    """All real series available locally: code -> meta + coverage."""
    cat = {}
    for name in ("egypt_worldbank", "egypt_imf_weo", "global_energy_eia"):
        for r in load_rows(name):
            k = (r["source"], r["code"])
            c = cat.setdefault(k, {"source": r["source"], "code": r["code"],
                "en": r["indicator_en"], "ar": r.get("indicator_ar", ""),
                "unit": r.get("unit", ""), "years": []})
            c["years"].append(r["year"])
    for c in cat.values():
        c["n"] = len(c["years"]); c["first"] = min(c["years"]); c["last"] = max(c["years"])
        del c["years"]
    return sorted(cat.values(), key=lambda c: (c["source"], c["code"]))

def ols(xs, ys):
    """Simple OLS y=a+b*x. Returns dict or None. Descriptive, NOT causal."""
    n = len(xs)
    if n < 5: return None
    mx, my = sum(xs)/n, sum(ys)/n
    sxx = sum((x-mx)**2 for x in xs); sxy = sum((x-mx)*(y-my) for x, y in zip(xs, ys))
    if sxx == 0: return None
    b = sxy/sxx; a = my - b*mx
    ss_res = sum((y-(a+b*x))**2 for x, y in zip(xs, ys))
    ss_tot = sum((y-my)**2 for y in ys)
    r2 = 1 - ss_res/ss_tot if ss_tot else 0.0
    se_b = math.sqrt(ss_res/(n-2)/sxx) if n > 2 else float("nan")
    return {"n": n, "intercept": a, "slope": b, "r2": r2, "se_slope": se_b,
            "t_slope": b/se_b if se_b else float("nan")}

def _forecast(method, hist):
    """hist = [(year,value), ...] strictly before target year."""
    vals = [v for _, v in hist]
    if method == "naive_last": return vals[-1]
    if method == "mean_3y": return sum(vals[-3:])/len(vals[-3:])
    if method == "drift_5y":
        d = [vals[i]-vals[i-1] for i in range(max(1, len(vals)-5), len(vals))]
        return vals[-1] + (sum(d)/len(d) if d else 0.0)
    if method == "ar1":
        fit = ols(vals[:-1], vals[1:])
        return fit["intercept"] + fit["slope"]*vals[-1] if fit else vals[-1]
    raise ValueError(method)

METHODS = ("naive_last", "mean_3y", "drift_5y", "ar1")

def backtest(data, min_hist=8, methods=METHODS):
    """Expanding-window 1-step backtest. data=[(year,value)] sorted.
    Returns {method: {n, mae, rmse, bias, rows:[{year,forecast,actual,error}]}}.
    error = forecast - actual (positive = over-forecast)."""
    data = sorted(data); out = {}
    for m in methods:
        rows = []
        for i in range(min_hist, len(data)):
            hist, (year, actual) = data[:i], data[i]  # hist years all < year
            assert all(y < year for y, _ in hist), "lookahead!"
            f = _forecast(m, hist)
            rows.append({"year": year, "forecast": round(f, 4),
                         "actual": actual, "error": round(f-actual, 4)})
        if rows:
            errs = [r["error"] for r in rows]
            out[m] = {"n": len(rows),
                      "mae": round(sum(abs(e) for e in errs)/len(errs), 4),
                      "rmse": round(math.sqrt(sum(e*e for e in errs)/len(errs)), 4),
                      "bias": round(sum(errs)/len(errs), 4), "rows": rows}
    return out

def pct_changes(data):
    d = dict(data)
    return {y: (d[y]/d[y-1]-1)*100 for y in sorted(d) if y-1 in d and d[y-1]}

def elasticity(rows_wb, rows_fred):
    """Descriptive co-movement regressions on REAL data (not causal claims).
    Each: y ~ x with n, slope, R2, t. Reported with caveats wherever shown."""
    infl = dict(series(rows_wb, "FP.CPI.TOTL.ZG"))
    growth = dict(series(rows_wb, "NY.GDP.MKTP.KD.ZG"))
    ca = dict(series(rows_wb, "BN.CAB.XOKA.GD.ZS"))
    fx_dep = pct_changes(series(rows_wb, "PA.NUS.FCRF"))       # + = EGP depreciation
    brent_chg = pct_changes(series(rows_fred, "RBRTE", "GLOBAL"))
    def pair(yd, xd, lag=0):
        yrs = [y for y in sorted(yd) if y-lag in xd]
        fit = ols([xd[y-lag] for y in yrs], [yd[y] for y in yrs])
        return {**fit, "years": [min(yrs), max(yrs)]} if fit else None
    return {
      "inflation_on_egp_depreciation_same_year": pair(infl, fx_dep),
      "inflation_on_egp_depreciation_lag1": pair(infl, fx_dep, lag=1),
      "growth_on_brent_change": pair(growth, brent_chg),
      "current_account_on_brent_change": pair(ca, brent_chg),
    }

if __name__ == "__main__":
    wb, fred = load_rows("egypt_worldbank"), load_rows("global_energy_eia")
    for code in ("NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG"):
        bt = backtest(series(wb, code))
        print(code, {m: {k: v[k] for k in ("n","mae","rmse","bias")} for m, v in bt.items()})
    print(json.dumps(elasticity(wb, fred), indent=1))
