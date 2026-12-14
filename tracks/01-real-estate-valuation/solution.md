> **V2 REAL-DATA UPGRADE (2026-12-14):** prototype now runs on 1,000 real
> CC-BY-4.0 listings (850 usable), real holdout MedAPE 23.8% (apt 20.5%),
> Dec-2026 market anchors + CAPMAS/NUCA/Law 88/2025. See data/DATA_CARD.md,
> GITHUB_RESEARCH.md, SUBMISSION.md, QC.md. Synthetic claims below are superseded.

# قيمة QIMA — Evidence-First Valuation for Government
**RE-01 Smart Real Estate Valuation · ITIDA Impact Hackathon 2026 · Phase 1 concept**
*QIMA = قيمة (value). Tagline: «كل رقم له دليل» — every number ships with its evidence.*

## Problem & users (not citizens)
Real Estate Tax Authority, ETA, and sister entities must value property for tax, fees,
disputes, and state-asset decisions — today: manual committees, stale zone tables,
inconsistent values for near-identical units, weak audit trail when challenged.
Asking prices mislead twice: installment list prices inflate nominal EGP/m2 (an 8-year
plan at 18% discount rate is worth ~57.5% of nominal in present value — proven in our
prototype), and portals mix finished/core-shell, resale/off-plan. **QIMA gives an
official an indicative market + rental value in seconds, with comparables, factors,
source+date, and a confidence grade they can defend in front of a committee or court.**

## The differentiated idea (why generic AVMs lose)
Generic entries: scrape listings → XGBoost → one number. QIMA wins on the *government* job:
1. **Audit pack per estimate** — value, 80% interval, confidence grade A–D, top factors
   (SHAP, Arabic), 8 adjusted comparables with source+date, model+data version, FRA
   191/2026-aligned report structure. The estimate is *defensible*, not just accurate.
2. **Cash-equivalent normalisation** — every installment price converted to present
   value (down payment + discounted annuity, CBE-linked rate) before training.
   Competitors training on nominal developer prices systematically overvalue off-plan.
3. **Homogeneous-zone price map as a product** — zones clustered by price behaviour
   (not just admin borders), avg/median EGP/m2 by use (residential/commercial/admin/
   industrial/hotel/land), refreshed monthly, exportable to replace stale tables.
4. **Honest uncertainty + widening protocol** — thin comparables → widen zone→city→
   nearby homogeneous zones, confidence visibly downgraded, field-visit flag at grade D.
   Never a fake-precise number.
5. **Offline field app** — inspector captures photos/attributes offline, gets on-device
   indicative range from cached zone model, syncs for full audit pack. Welcomed by track.
6. **Known-value accuracy harness** — spatial-blocked holdout + NUCA auction/known-sale
   benchmarks, MedAPE / %within±10/15% / COD / PRD (IAAO ratio-study metrics, from
   OpenAVMKit/Cook County practice) reported per zone×use. Judged on accuracy → we
   optimise and *publish* the metric they judge.

## Architecture
```
Sources (portals*, developer lists, OSM/Overture, CAPMAS, NUCA auctions, CBE rates)
  → Ingest: ToS-respecting collectors, dedupe, PII strip, source+date lineage
  → Normalise: installment→PV, finish/area harmonisation, outlier trim, time index
  → Features: hedonic attrs + geospatial (OSMnx distances: metro/school/hospital,
    road class) + zone price lags (leakage-safe, cutoff-dated)
  → Models: LightGBM (+XGBoost/CatBoost ensemble) per use-family; hedonic ridge
    baseline; comparables engine (geo+attribute kNN, hedonic-adjusted)
  → Blend by confidence; MAPIE conformal intervals; SHAP factors (Arabic labels)
  → Serve: FastAPI (REST, API keys, audit log), Arabic-first RTL web UI (EN toggle),
    price-map (MapLibre), offline PWA field app, PDF audit pack
  → Govern: MLflow registry, data/model version on every estimate, drift monitors
*scraping only where ToS/robots allow; partnerships/APIs preferred for production
```
Rental value: separate rent model (same features) cross-checked with zone gross-yield
bands (Property Finder Dec 2026: ~3.3–6.1% unfurnished) — two methods must agree or
confidence drops. Land/hotel/industrial: thinner data → wider intervals, income/cost
cross-checks noted per FRA guidance, never hidden.

## MVP scope — Phase 2 (10 Jan–4 Feb 2027)
- Weeks 1–2: collectors for 2–3 portals + developer lists (Greater Cairo + Alexandria +
  2 Delta cities), dedupe/PV pipeline, OSM features, zone clustering v1.
- Week 3: LightGBM + comps + conformal + SHAP; spatial-CV accuracy report.
- Week 4: Arabic UI + price map + API + audit-pack PDF; offline PWA shell; 5-min video
  + technical report. **Prototype already proves the mechanics** (stdlib demo:
  hedonic+comps blend, PV, widening, price map; synthetic holdout MedAPE 8.5%).

## Demo script (5 min video)
1. (0:00) Hook: same 150 m2, two official values 40% apart — which is right?
2. Enter unit (Arabic UI) → value + interval + grade B in <3 s.
3. Open audit pack: 8 comparables, one installment listing visibly converted
   95,256 → 49,175 EGP/m2 cash. «ده الفرق بين سعر القائمة والقيمة الحقيقية.»
4. Price map: New Cairo vs Mansoura, commercial vs residential toggle.
5. Thin-data village unit → widening banner + grade D + field-visit flag (honesty beat).
6. API call from a mock ETA screen; offline field capture → sync.
7. Accuracy slide: holdout MedAPE + %within±15% per zone; close + ask.

## KPIs
Accuracy: MedAPE ≤10% residential Greater Cairo (target), ≥70% within ±15%, interval
coverage ≈80% at 80% nominal. Ops: estimate <3 s API p95; monthly zone-map refresh;
audit pack on 100% of estimates. Impact: committee cycle days→minutes for indicative
stage; inter-official variance on same unit ↓; dispute rate on QIMA-backed values.

## Risks & mitigations
Asking≠sale bias → zone discount factors + auction/known-sale anchors · ToS/legal →
collectors respect ToS/robots, facts not content, PII stripped, partnership path ·
Thin rural/industrial/hotel data → widening + grade D + field app, no fake precision ·
Model drift/inflation → monthly retrain, hedonic time index, drift alarms · AGPL
components → reference-only unless licensed/open-sourced (see research.md) · Officials
distrust black box → audit pack + Arabic factors + human-in-the-loop override with reason.

## Contract / business model
Government SaaS/on-prem licence per entity (data stays in Egypt / entity cloud),
annual model+data refresh subscription, per-API-call tier for sister entities,
implementation + training for valuation committees, optional field-app rollout.
Sustainability: recurring refresh revenue funds collectors + retraining; open-core
(methods/metrics published) builds trust without giving away Egypt data assets.

## Phase-1 evaluation mapping
Impact 30% — fairer tax base, fewer disputes, faster state decisions · Innovation 20% —
PV normalisation + audit pack + homogeneous zones + honest widening · Technical 20% —
proven OSS stack (LightGBM/SHAP/MAPIE/PostGIS), spatial CV, working prototype today ·
Feasibility 15% — public data only, 4-week MVP scoped above · Team/sustainability 15% —
recurring government contract model, roles in concept-note.
