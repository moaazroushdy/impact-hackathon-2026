# RE-01 Research — OSS to build on + Egypt public data
*Verified 2026-12-14 via web search + GitHub API (rate-limited partway; stars marked ≈ where the API check was blocked — re-verify before citing publicly). Licences from GitHub API / project pages.*

## 1. Open-source projects: reuse vs build

| Project | URL | Stars | Licence | Reuse | Build ourselves |
|---|---|---|---|---|---|
| **OpenAVMKit** (Center for Land Economics) | https://github.com/larsiusprime/openavmkit | 101 ✓API | AGPL-3.0 (commercial licence offered; API: NOASSERTION — check repo LICENSE) | Mass-appraisal pipeline design: OSM/Overture enrichment, sales cleaning, LightGBM/XGBoost/CatBoost/GWR/comps through one interface, IAAO ratio studies (COD/PRD/PRB), per-feature contributions | Egypt data adapters, Arabic UI, FRA-191 report format. **AGPL caution:** using it as a library in a government SaaS may trigger copyleft on network use — either comply (open our code) or buy commercial licence or reimplement patterns. Decide before Phase 2, do not silently vendor it. |
| **Cook County Assessor AVM** | https://github.com/ccao-data/model-res-avm | 73 ✓API | AGPL-3.0 ✓API | Gold-standard *government* AVM reference: LightGBM, sales validation, feature importance, CI that fails if outputs shift — copy the governance/QA pattern | Same AGPL caution; use as reference architecture, not copy-paste |
| **LightGBM** | https://github.com/microsoft/LightGBM | ≈18k | MIT | Core hedonic GBM (fast, tabular, categorical zone/use) | Feature engineering, calibration |
| **XGBoost / CatBoost** | https://github.com/dmlc/xgboost · https://github.com/catboost/catboost | ≈27k / ≈8k | Apache-2.0 | Ensemble members + cross-check; CatBoost handles high-cardinality districts | Stacking weights by zone density |
| **scikit-learn** | https://github.com/scikit-learn/scikit-learn | ≈65k | BSD-3 | Ridge baseline, quantile regression, spatial CV, pipelines | — |
| **SHAP** | https://github.com/shap/shap | ≈24k | MIT | Per-estimate factor explanations (official requirement) | Arabic factor labels + FRA-style narrative |
| **MAPIE** | https://github.com/scikit-learn-contrib/MAPIE | 1,720 ✓API | BSD-3 ✓API | Conformal prediction intervals → honest confidence | Grade A–D mapping + widening penalty |
| **OSMnx** | https://github.com/gboeing/osmnx | 5,935 ✓API | MIT ✓API | Street network, POI distances (metro/school/hospital) from OpenStreetMap | Egypt POI cleaning (Arabic names) |
| **GeoPandas + PostGIS** | https://github.com/geopandas/geopandas · https://github.com/postgis/postgis | 5,331 / 2,280 ✓API | BSD-3 / GPL-2.0 (server, fine as infra) | Homogeneous-zone polygons, spatial joins, price-map aggregation | Zone definition for Egypt (see solution) |
| **MapLibre GL JS / Leaflet** | https://github.com/maplibre/maplibre-gl-js · https://github.com/Leaflet/Leaflet | ≈9k / ≈42k | BSD-3 / BSD-2 | Price-map front end, offline tiles for field app | Arabic RTL map UX |
| **FastAPI** | https://github.com/fastapi/fastapi | ≈85k | MIT | Valuation APIs (official requirement) | Auth, audit log, rate limits |
| **MLflow** | https://github.com/mlflow/mlflow | 29,219 ✓API | Apache-2.0 ✓API | Model registry/versioning → every estimate traceable to model+data version | Retention policy |
| THAMAN (NYC+Riyadh AVM) | https://github.com/turkialm/thaman-v2 | small/new | check repo | *Reference only:* bilingual AR/EN RTL AVM UX, SHAP drivers, spatial GroupKFold, MedAPE reporting — proof the pattern works in Arabic | Do not reuse code until licence verified |
| ai-real-estate-assistant | https://github.com/AleksNeStu/ai-real-estate-assistant | 332 ✓API | MIT ✓API | CMA (comparative market analysis) wizard UX ideas | Government workflow differs; ideas only |

**Attribution rule:** keep a `NOTICE` file listing every reused component + licence; AGPL components (OpenAVMKit, Cook County) are reference/pattern sources unless we open-source or licence commercially — this is stated openly in the proposal (judges reward licence literacy, punish silent copying).

**Evidence the approach works:** Santiago AVM study (PLOS ONE 2025): LightGBM+SHAP MdAPE 6.84%, R² 0.95 vs hedonic-SAR worse — GBM + explainability is the right core. Cook County runs LightGBM AVM for real tax assessment. THAMAN Riyadh: spatial-CV MedAPE ~8–14%.

## 2. Real public Egypt data sources (no government data provided)

| Source | What | Legality / method |
|---|---|---|
| Property Finder Egypt, Aqarmap, Dubizzle Egypt (OLX), Bayut Egypt, Nawy, Sakneen | Asking listings sale+rent, area, type, district; Aqarmap price index | **Scraping allowed per track rules respecting ToS/IP/privacy:** check each ToS + robots.txt, rate-limit, no personal data (strip phone/names), store facts (price/area/district) not copied photos/text, attribute source+date per record. Prefer official APIs/partnerships for production; asking ≠ transaction → apply asking-to-sale discount learned per zone |
| Developer price lists (published) | Off-plan list prices + installment plans (down %, years) | Public marketing material; record plan terms → PV conversion is our edge |
| OpenStreetMap (ODbL) | Roads, metro/rail stations, schools, hospitals, admin boundaries, building footprints | ODbL: attribution + share-alike for derived DBs — keep OSM layer separable |
| Overture Maps | Building footprints | Permissive (CDLA/ODbL mix per layer — check) |
| CAPMAS (capmas.gov.eg) | Census, population, housing units, inflation/CPI | Public statistics; cite; use for zone demographics + time-index deflation |
| NUCA / new-city authorities (New Cairo, New Capital, 6 Oct, Zayed…) | Land auction results, plot prices, project announcements | Public announcements; auctions = rare *transaction* ground truth for land |
| Central Bank of Egypt | Mortgage rates, interest rates | Public; discount rate for installment PV |
| FRA | Decision 191/2026 valuation standards (guidance per track) | Follow report structure/terminology |
| Published market reports (Aqarmap index, Property Finder medians, Touch It/Tarteel indices) | Zone EGP/m2 medians for sanity anchors: e.g. Property Finder 8 Dec 2026 — Egypt median ready apt 47,595 EGP/m2, New Cairo 61,824, Zayed 46,378, 6 Oct 39,797, Maadi 29,241; gross yields 3.3–6.1% unfurnished. Developer-list medians run far higher (installment-inflated) — exactly why PV conversion matters | Cite, don't republish wholesale; use as validation anchors |

**Data honesty:** listings are asking prices with duplicates, bait prices, and installment inflation. Pipeline must dedupe (same unit across portals), outlier-trim per zone×use, convert installments to PV, time-adjust with a hedonic index, and label every estimate with source mix + date + confidence. Synthetic data only for demo gaps, always labelled (as in prototype).
