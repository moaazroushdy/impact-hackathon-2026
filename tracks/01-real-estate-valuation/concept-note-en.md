# Concept Note — QIMA قيمة (RE-01 Smart Real Estate Valuation)
**ITIDA Impact Hackathon 2026 — Public Finance · deadline 17 Dec 2026**

**Title:** QIMA — "Every number ships with its evidence": defensible indicative
valuation for government entities.

**Problem:** The Real Estate Tax Authority, ETA and state entities need fast,
consistent, committee/court-defensible indicative market + rental values; today:
manual committees, stale zone tables, divergent values for near-identical units.
Asking prices mislead twice — installment list prices far exceed present value
(8y plan, 10% down, 18% discount ⇒ PV = 57.5% of nominal), and portals mix
finished/core-shell, resale/off-plan. In our real 1,000-listing sample, New Cairo
median is 83,333 EGP/m² list vs 54,839 cash-equivalent: training on nominal
developer prices systematically overvalues off-plan property.

**Solution:** AI estimating market + rental value (residential/commercial/admin/
industrial/hotel/land) from public data only; every installment price converted
to present value before training; every estimate ships an **audit pack** — value,
80% interval, confidence grade A–D, top factors in Arabic, 8 real comparables
with source+date, model+data version — aligned to Egyptian valuation standards
guidance (FRA Decision 191/2026 per track brief). Monthly homogeneous-zone price
map (median EGP/m² by use, zones clustered by price behaviour), Arabic-first UI,
APIs, offline field app. Thin comparables ⇒ widen search, visibly downgrade
confidence, field-visit flag at grade D. Never a fake-precise number. Future
integration: national Property ID (Law 88/2025, CAPMAS-led database).

**Innovation:** cash-equivalent normalisation + audit pack per number +
price-behaviour zones + calibrated (conformal) uncertainty + declared widening.

**Impact (30%):** fairer tax base, fewer disputes, faster state-asset decisions,
consistent values across offices; ~42m housing units and 212k executed in
2024/25 (CAPMAS) mean small per-m² bias compounds to billions.

**Evidence today:** working prototype on **real data** (1,000 listings, CC-BY-4.0,
850 usable after documented cleaning): holdout MedAPE 23.8% (apartments 20.5%)
with a plain ridge baseline — an honest floor; Phase-2 target ≤10% with
LightGBM + geospatial features + wider data. No unmeasured accuracy claimed.

**Feasibility (15%):** public data, clear licences, proven OSS
(LightGBM/SHAP/MAPIE/PostGIS), scoped 4-week Phase-2 MVP (10 Jan–4 Feb 2027).

**Team (3–5):** data engineer, ML/geospatial engineer, Arabic-UI developer,
certified valuation expert, product/government-contracting lead.
**Sustainability:** annual government licence + data/model refresh subscription
+ committee training.

**Update (2026-12-14):** full-stack app now in `app/` — FastAPI + Arabic RTL
frontend, LightGBM tuned by Optuna (holdout MedAPE 23.7%, ±15% hit 34.7%),
Google OR-Tools CP-SAT for comparable selection and budget-portfolio
optimization, SHAP explanations, 7/7 tests passing, one-command run.
