# QIMA — Submission Pack (KPIs · plan · budget · risks · demo)
Evaluation: Impact 30 · Innovation 20 · Technical 20 · Feasibility 15 · Team/Sustainability 15.

## KPI plan (aligned to weights; baseline = measured 2026-12-14, target = Phase 2)
| Weight | KPI | Baseline (real, today) | Phase-2 target | How measured |
|---|---|---|---|---|
| Impact 30 | Indicative valuation cycle time | days (committee) | <3 s API, minutes w/ review | pilot timestamps |
| Impact 30 | Inter-official variance, same unit | unmeasured (pilot week 1) | −50% vs manual | blind duplicate valuations |
| Impact 30 | Dispute rate on QIMA-backed values | — | tracked, < manual cohort | authority records |
| Innovation 20 | Estimates with full audit pack | 100% in prototype | 100% | audit-log check |
| Innovation 20 | Installment listings PV-normalised | 100% of plan-bearing rows | 100% | pipeline test |
| Technical 20 | MedAPE (residential, Greater Cairo) | 23.8% all-type / 20.5% apt (real holdout) | ≤10%; ≥70% within ±15% | spatial-blocked holdout + NUCA/known-sale anchors; IAAO COD/PRD |
| Technical 20 | 80% interval coverage | q80-calibrated in prototype | 75–85% realised | holdout coverage |
| Feasibility 15 | Data sources live w/ licence | 1 CC-BY dataset + 17 anchors | 3 portals + OSM + CAPMAS + NUCA | DATA_CARD |
| Team/Sust. 15 | Pilot → paid licence conversion | — | 1 entity LOI | contracting |

## Implementation plan — Phase 2 MVP (10 Jan–4 Feb 2027, 4 weeks, team 3–5)
- **W1 Data:** ToS-respecting collectors/partnerships (2–3 portals + developer lists),
  dedupe/PII-strip/lineage, PV pipeline, OSM features (OSMnx), zone clustering v1.
- **W2 Model:** LightGBM + XGBoost/CatBoost ensemble, comps engine, MAPIE conformal,
  SHAP Arabic factors, spatial-CV accuracy report (publish MedAPE/COD/PRD per zone×use).
- **W3 Product:** Arabic RTL UI + MapLibre price map + FastAPI (keys, audit log) +
  PDF audit pack + offline PWA field shell.
- **W4 Prove:** pilot governorate run, known-value harness vs NUCA auctions,
  5-min video + technical report, licence decision on AGPL components, NOTICE file.

## Budget (indicative, EGP — assumptions labelled, verify before contracting)
| Item | Phase-2 (4 wks) | Year-1 run |
|---|---|---|
| Team (5, blended) | 350,000 | 3,600,000 |
| Cloud/hosting in Egypt + tiles | 25,000 | 360,000 |
| Data partnerships / portal APIs | 0–50,000 | 300,000 |
| Valuation-expert review + pilot training | 40,000 | 240,000 |
| Legal (ToS/PDPL/licences) | 30,000 | 120,000 |
| **Total** | **≈445–495k** | **≈4.62m** |
Revenue: per-entity annual licence + refresh subscription + per-API tier +
implementation/training. Break-even ≈ 2 mid-size entities at 2.5m EGP/yr (assumption).

## Risks / IP / privacy
Asking≠sale bias → zone discount factors + auction anchors, label indicative ·
ToS/legal → facts not content, robots/rate-limit, partnership path, no PII ·
PDPL 151/2020 → no personal data stored; Property ID integration only via CAPMAS ·
Thin rural/industrial/hotel → widening + grade D + field app ·
Drift/inflation → monthly retrain, CPI time index, drift alarms ·
AGPL (OpenAVMKit/Cook County) → pattern-only until licence decision ·
Black-box distrust → audit pack, Arabic factors, human override with reason ·
Our IP: PV normalisation, zone clustering, Egypt data assets, audit-pack format;
open-core methods/metrics published for trust.

## 5-minute demo video script / storyboard
| Time | Visual | Say (Egyptian Arabic) |
|---|---|---|
| 0:00–0:30 | Same 150m² New Cairo flat, two official stamps 40% apart | «نفس الشقة… قيمتين رسميتين فرقهم ٤٠٪. مين الصح؟» [pause] |
| 0:30–1:15 | Arabic UI: enter unit → 6,815,550 EGP, interval, grade A | «قيمة بتجاوب في ثواني — بس الأهم: بتقول ليه.» |
| 1:15–2:15 | Audit pack: 8 real comps; Hyde Park 89,045 list (10y) → 43,575 cash | «ده الفرق بين سعر القائمة والقيمة الحقيقية.» |
| 2:15–3:00 | Price map: New Cairo 83,333→54,839; Alexandria, Zayed, Capital | «خريطة أسعار بتتحدث شهريًا بدل جداول قديمة.» |
| 3:00–3:45 | Mansoura unit → widening banner, grade D, field flag | «لما البيانات قليلة، بنقول كده — مش بنخترع رقم.» |
| 3:45–4:30 | API call from mock ETA screen; offline capture → sync | «تكامل مع أنظمة الجهة، وشغل ميداني من غير نت.» |
| 4:30–5:00 | Accuracy honesty slide (23.8% baseline → ≤10% target) + ask | «كل رقم له دليل. ادّونا جهة تجريبية ومحافظة واحدة.» |
