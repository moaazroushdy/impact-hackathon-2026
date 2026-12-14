# QIMA prototype — قيمة (RE-01 demo)

**SYNTHETIC-BUT-REALISTIC DATA ONLY** (seed 42, 2,400 generated listings, 12 Egyptian zones,
6 uses). Not real listings, not a valuation of any real property. Anchors are order-of-magnitude
2025–26 asking levels (see ../research.md); the point is proving the mechanics end-to-end.

## Run (Python 3, stdlib only — no pip)
```bash
python3 qima.py                      # default: 150 m2 residential, New Cairo
python3 qima.py --zone "Mansoura (المنصورة)" --use commercial --area 90 --age 12
python3 qima.py --selftest --html    # holdout sanity check + Arabic report.html
python3 qima.py --export-csv         # dump synthetic listings
```
Zones: New Cairo, Nasr City, Maadi, Zamalek, New Capital, 6th of October, Sheikh Zayed,
Alexandria Smouha, Mansoura, Tanta, Assiut, Luxor. Uses: residential/commercial/admin/
industrial/hotel/land.

## What it proves (mapped to RE-01 requirements)
| Requirement | Where |
|---|---|
| Market + rental indicative value | blend output + gross-yield rental |
| Factors, source+date, confidence | top log-contributions, source/date line, grade A–D + 80% interval |
| Comparables | 8 nearest, feature-adjusted, shown with list→cash conversion |
| Installment → present value | `pv_factor()` annuity discount (8y plan: nominal 100 → PV 57.5 @18%) |
| Insufficient comps → widen | tiered search same-zone → same-city → same-use, tier printed, confidence penalised |
| Price map homogeneous zones EGP/m2 by use | printed table + report.html |
| All property types | 6 uses in generator + model dummies |

Model: hedonic ridge regression on log(cash EGP/m2) (zone/use dummies, area, age, floor,
finish, metro/school distance) blended 45/55 with adjusted-comparables median.
Production replaces ridge with LightGBM + SHAP + conformal intervals (see ../solution.md);
the interfaces (estimate, factors, comps, confidence, source/date) stay identical.

## Smoke test (2026-12-14, recorded in run-output.txt)
Default subject: **7,721,668 EGP (51,478 EGP/m2)**, 80% interval 6.68–8.92M, confidence B,
rental 30,887 EGP/mo. Holdout (n=300 synthetic): **MedAPE 8.5%, 76.3% within ±15%** —
sanity check on synthetic data only, NOT a real-world accuracy claim.
