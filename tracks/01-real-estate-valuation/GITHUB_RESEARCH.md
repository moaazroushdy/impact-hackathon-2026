# GITHUB_RESEARCH — best OSS for QIMA (verified via GitHub API 2026-12-14)

Stars/license/last-push below are **live API values on 2026-12-14**, not memory.

| Layer | Chosen | Stars | License | Last push | Why it wins | Alternatives rejected / caution |
|---|---|---:|---|---|---|---|
| Mass-appraisal pattern | OpenAVMKit (larsiusprime/openavmkit) | 101 | NOASSERTION (AGPL-3.0 per project; commercial licence offered) | 2026-12-10 | Only OSS built for government mass appraisal: OSM/Overture enrichment, sales cleaning, LightGBM/XGBoost/CatBoost/GWR/comps one interface, IAAO ratio studies (COD/PRD/PRB) | **Reference/pattern only** until licence decision: AGPL network copyleft vs gov SaaS — open-source our code, buy commercial, or reimplement patterns. Never silently vendor. |
| Gov AVM governance | Cook County Assessor (ccao-data/model-res-avm) | 73 | AGPL-3.0 | 2026-12-11 | Real tax-assessment AVM in production; LightGBM + sales validation + CI that fails on output drift = governance template | Same AGPL caution; copy QA pattern, not code |
| Core model | LightGBM (microsoft/LightGBM) | 19,077 | MIT | 2026-12-14 | Fast tabular GBM, categorical zone/type; Santiago AVM study (PLOS ONE 2025) LightGBM+SHAP MdAPE 6.84% | XGBoost 29,075 Apache-2.0 + CatBoost 9,245 Apache-2.0 as ensemble/cross-check, not core (slower / heavier) |
| Baseline + CV | scikit-learn | 68,512 | BSD-3 | 2026-12-14 | Ridge baseline (our prototype), spatial GroupKFold, pipelines | — |
| Explainability | SHAP (shap/shap) | 25,926 | MIT | 2026-12-13 | Per-estimate Arabic factor list officials can defend | LIME (unstable local fits), plain feature-importance (global only, not per-unit) |
| Honest intervals | MAPIE (scikit-learn-contrib/MAPIE) | 1,720 | BSD-3 | 2026-12-09 | Conformal intervals with coverage guarantee → confidence grade A–D | Quantile GBM (no coverage guarantee), naive ±% (fake precision) |
| Geospatial features | OSMnx (gboeing/osmnx) | 5,936 | MIT | 2026-12-13 | Metro/school/hospital distances from OSM (ODbL data) | Raw Overpass (we tried; timeouts), Google Places (paid, licence) |
| Geo dataframes / zones | GeoPandas 5,332 BSD-3 + PostGIS (GPL-2.0 server) + H3 (uber/h3) 6,801 Apache-2.0 | — | — | 2026-12 | Homogeneous-zone polygons, spatial joins; H3 hex cells for price map | Admin borders only (price behaviour crosses them) |
| Price-map front end | MapLibre GL JS | 12,314 | NOASSERTION (BSD-style; verify LICENSE file) | 2026-12-14 | Vector tiles, RTL-capable, offline tiles for field app | Leaflet 46,071 BSD-2 (simpler, weaker vector/3D) — fallback |
| API | FastAPI | 105,380 | MIT | 2026-12-11 | Typed REST + OpenAPI for ETA/authority integration | Flask/Django (heavier / less typed) |
| Analytics store | DuckDB | 43,988 | MIT | 2026-12-14 | In-process OLAP on listing parquet; zero-ops pilot | Postgres-only (fine later via PostGIS) |
| Model registry | MLflow | 29,220 | Apache-2.0 | 2026-12-14 | Every estimate stamped model+data version = audit trail | Ad-hoc folders (unauditable) |
| Pilot UI (internal) | Streamlit | 46,757 | Apache-2.0 | 2026-12-14 | 1-day internal demo | Not the citizen/official Arabic RTL UI (custom) |

**Architecture decision:** permissive core (MIT/BSD/Apache) we can ship to
government; AGPL projects (OpenAVMKit, Cook County) as *pattern references*
with an explicit licence decision gate before Phase 2. `NOTICE` file required
in repo listing every component + licence. Attribution in presentation slide 9.
