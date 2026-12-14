# بوصلة القرار | Decision Compass — Solution (DEC-03)

**One line:** Institutional memory + forecast accountability + transparent
scenario math for Egypt's Ministry of Finance — an assistant that shows its
evidence and assumptions, never a black-box replacement for the decision-maker.
**الخلاصة:** ذاكرة مؤسسية + محاسبة توقعات + حساب سيناريوهات شفاف — مساعد
يُظهر أدلته وافتراضاته، لا بديل أسود عن صانع القرار.

## Users
- **Primary:** MoF macro-fiscal unit analysts & advisors preparing briefs for leadership.
- **Secondary:** Minister's office (1-page briefs), debt management unit (rates/FX scenarios),
  budget sector teams (subsidy/commodity exposure).
- **Not users:** public/media (internal decision support; outputs reviewed before any release).

## The pain (why now)
Reports arrive faster than institutions can remember: IMF, World Bank, investment
banks, think tanks — AR and EN, PDF and tables. When oil jumps or global rates
rise, the question "what did we forecast last time, who was right, and what does
+$10 oil do to *our* budget?" takes days of manual archaeology. Compass answers
in minutes, with receipts.

## Architecture (5 loops)
```
SOURCES (public only)        INGESTION              MEMORY
MoF monthly report ─┐   Docling/MarkItDown    ┌─ Claim store (Postgres+pgvector)
IMF/WB/CBE/CAPMAS ──┼─► OCR(AR) · tables ────►│  claim: who·what·when·value·
Banks/think tanks ──┘   chunk · embed BGE-M3  │  horizon·source·page·quote
                                              └─ Indicator store (WDI/IMF/MoF)
        │                                            │
        ▼                                            ▼
FORECAST-vs-ACTUAL TRACKER              SCENARIO ENGINE
every forecast scored when actuals      oil/rates/FX/commodity shocks →
land: bias, MAE, by institution         budget sensitivities, coefficients
& topic; drift/shift alerts             + CIs + labelled assumptions
        └──────────────┬─────────────────────────┘
                       ▼
        BRIEF GENERATOR AR/EN (1-page + annex)
        3 alternatives · evidence links · assumptions box · risks
```

1. **Ingestion:** scheduled crawlers + manual upload; Docling parse, Arabic OCR
   (Tesseract `ara`), table extraction cross-checked (Camelot); dedup by hash;
   every chunk keeps source, date, language, page.
2. **Claim/forecast extraction with provenance:** LLM structured extraction into
   a frozen JSON schema `{institution, indicator, value, unit, horizon, date,
   quote, page, confidence}`; low-confidence → human review queue. No claim
   without a clickable quote. (Contract-first: schema versioned, validated.)
3. **Forecast-vs-actual tracker:** when MoF/CAPMAS/CBE actuals publish, open
   forecasts auto-score; dashboards show who over/under-shoots, by topic —
   institutional learning, and a credibility weight for new reports.
4. **Scenario engine:** transparent sensitivity model linking oil, global
   rates, EGP, commodity prices → subsidy bill, debt service, deficit, debt/GDP.
   Coefficients estimated (statsmodels VAR/elasticities) + expert-calibrated
   with MoF; every output shows assumption box + uncertainty interval (PyMC).
   Example reports from the track are first-class templates: global rates →
   public finance; oil ↑ → budget; rate hike cost/benefit amid fuel-subsidy
   lifting; commodity prices → budget.
5. **Brief generator AR/EN:** 1-page decision brief + evidence annex +
   indicator dashboard; always 3 alternatives (absorb / phase / hedge-offset)
   with trade-offs; human approves before circulation. RTL-first Arabic,
   mirrored English.

**Gap/shift detection (verified 2026-12-14 on 25,136 real WDI obs):** WDI cash
deficit = zero Egypt values; central-gov debt only 2007 (85.8%); revenue/
expense/tax end 2015; IMF general-gov debt current (86.8% GDP 2025). Missing/
stale series, forecast dispersion spikes and narrative shifts raise alerts.
See data/DATA_CARD.md for counts, licenses, vintages, honest gaps.

## MVP (Phase 2: 10 Jan–4 Feb 2027)
- Ingest: MoF monthly reports (24 months) + IMF/WB Egypt reports + WDI/CBE series.
- Claim extraction + provenance UI; forecast tracker seeded with past WEO/MEM forecasts.
- Scenario engine v1: oil/rates/FX with labelled coefficients (prototype in this folder).
- Brief generator AR/EN (the 4 track example reports as templates) + dashboard.
- 5-min video + technical report. **Out of scope:** non-public data, automated decisions.

## Demo script (5 min)
1. (0:00) Hook: "Oil just jumped $10. The Minister asks: what does it cost us?"
2. (0:30) Upload today's IMF note (AR+EN) → claims extracted with page-level quotes.
3. (1:30) Tracker: "Last 3 oil forecasts: who was right?" — bias chart.
4. (2:30) Scenario sliders: oil +$10, rates +100bp, EGP −10% → budget impact,
   assumption box opened live. Change a coefficient → output updates, audit log shows it.
5. (3:45) One click → Arabic 1-page brief, 3 alternatives, evidence annex.
6. (4:30) Gap alert: missing fiscal series flagged, MoF report cited as authority.
   Close: "Compass remembers, scores, and shows its math. The decision stays human."

## KPIs
Brief turnaround days→<1h · % claims with verified provenance ≥98% · forecast
coverage (open forecasts scored) ≥90% · analyst adoption (weekly active) ·
scenario assumption audit pass 100% · AR/EN brief parity.

## Risks & mitigations
Hallucinated extraction → schema validation + quote-grounding + review queue.
Sensitive-data leakage → public sources only, on-prem/self-hosted models option,
role-based access. False precision → intervals + assumption labels everywhere.
Arabic OCR quality → dual-engine + table cross-check + confidence routing.
Political misuse → alternatives always plural; audit log; human sign-off.

## Contract / sustainability model
Phase 1 concept → Phase 2 MVP → pilot inside one MoF unit (fixed-scope,
success criteria agreed upfront) → annual support + model/data updates;
open-source core (MIT/Apache components), Egyptian team owns deployment,
training, and Arabic language tuning. Pricing after pilot scope — no invented figures.

## Why it wins (eval: impact 30 · innovation 20 · technical 20 · feasibility 15 · team 15)
- **Impact:** directly the Ministry's stated need; every brief faster + evidence-backed.
- **Innovation:** forecast accountability loop + gap detection — not another PDF chatbot.
- **Technical:** proven OSS stack, contract-first schemas, provenance by construction.
- **Feasibility:** public data only, MVP scoped to 4 templates, prototype already runs
  on live World Bank data (see `prototype/`).
- **Team:** [fill: names/roles — macro-fiscal domain + Arabic NLP + data engineering].
