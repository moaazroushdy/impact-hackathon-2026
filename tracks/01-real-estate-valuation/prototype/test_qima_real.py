#!/usr/bin/env python3
"""Smoke tests: python3 test_qima_real.py (stdlib only, exits non-zero on fail)."""
import qima_real as q
rows, dropped = q.load()
assert 800 <= len(rows) <= 900, len(rows)
assert abs(q.pv_factor(8, 10) - 0.575) < 0.01
assert q.pv_factor(0, 10) == 1.0 and q.pv_factor(10, 5) < q.pv_factor(5, 5)
ev, w, names, levels, q80 = q.evaluate(rows)
assert ev["holdout_n"] == 170 and 15 < ev["MedAPE_pct"] < 35, ev
X, names, levels = q.design(rows); w = q.ridge(X, [__import__("math").log(r["ppm_cash"]) for r in rows])
est = q.estimate(rows, w, names, levels, q80, "New Cairo", "Apartment", 150, 3, 2, "Fully Finished", "Ready")
assert est["grade"] in "AB" and len(est["comps"]) == 8 and est["interval_80"][0] < est["value_egp"] < est["interval_80"][1]
thin = q.estimate(rows, w, names, levels, q80, "Mansoura", "Apartment", 120, 3, 2, "Fully Finished", "Ready")
assert thin["grade"] == "D" and "widened" in thin["tier"], thin["grade"]
pm = q.price_map(rows); assert pm["New Cairo"]["median_cash_ppm"] < pm["New Cairo"]["median_list_ppm"]
print("ALL TESTS PASS", len(rows), "rows | MedAPE", ev["MedAPE_pct"], "% | grade", est["grade"], "-> thin-data", thin["grade"])
