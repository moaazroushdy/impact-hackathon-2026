# QIMA قيمة — One-Page Executive Summary
**«كل رقم له دليل» — every number ships with its evidence.**
ITIDA Impact Hackathon 2026 · RE-01 · Public finance · deadline 17 Dec 2026

| | |
|---|---|
| **Pain** | Officials value property with manual committees + stale tables; asking prices inflate via installments (8y plan PV = 57.5% of nominal @18%). Same unit, two official values, dispute. |
| **Product** | Indicative market + rental value in seconds + audit pack (80% interval, grade A–D, Arabic factors, 8 real comps w/ source+date, model version) + monthly homogeneous-zone price map + API + offline field app. |
| **Real data today** | 1,000 real listings CC-BY-4.0 (PropertyFinder 642/Nawy 270/Dubizzle 66/Aqarmap 22, scraped Sep–Nov 2026), 850 usable; 97 compound benchmarks; Dec-2026 anchors: Tarteel 868 projects median 83,377 EGP/m², Touch It 10,935 units, Ahlan by-type, NUCA land 46,435 / 25,800 EGP/m², CAPMAS 212k units 2024/25. |
| **Honest baseline** | Ridge on real holdout: MedAPE 23.8%, ±15% hit 32.4% (apartments 20.5%/44.6%). Target Phase 2: ≤10% MedAPE residential Greater Cairo. We publish the metric judges judge. |
| **Edge** | PV normalisation (New Cairo 83,333 list → 54,839 cash median) + audit pack + honest widening/grade D. Generic AVMs give a number; QIMA gives a defensible number. |
| **Stack** | LightGBM 19,077★ MIT · SHAP 25,926★ · MAPIE conformal · OSMnx/PostGIS/H3 · MapLibre · FastAPI 105,380★ · MLflow. AGPL OpenAVMKit/Cook County = pattern reference, licence gate explicit. |
| **Ask** | Phase-2 slot + pilot entity (one authority, one governorate) + data partnership path. 4-week MVP, budget in SUBMISSION.md. |

## Update 2026-12-14 — full-stack app shipped (`app/`)
FastAPI backend + Arabic RTL frontend, one-command run (`app/run.sh`).
LightGBM tuned by Optuna (60 trials, 5-fold CV): holdout MedAPE **23.7%**,
within ±15% **34.7%**, within ±25% **54.1%** (ridge baseline 23.8/32.4/51.2).
Google OR-Tools CP-SAT selects comparables (diversity constraints) and the
optimal budget portfolio (anti-bait guardrails, 35% upside cap). SHAP factors
in UI/API. 7/7 tests pass; desktop+mobile screenshots in `app/screenshots/`.
