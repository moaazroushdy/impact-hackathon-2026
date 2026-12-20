# قيمة QIMA — Full-Stack App (Backend + Frontend)

Complete working project for ITIDA Impact Hackathon 2026, track RE-01
(Smart Real Estate Valuation). Built conscientiously on real data:
**850 usable real Egypt listings** (CC-BY-4.0, see `../data/DATA_CARD.md`).

> Interpretation note: the request "OR tools and higs optimizer" was read as
> **Google OR-Tools + a hyperparameter optimizer**. Both are really used:
> OR-Tools CP-SAT chooses comparables and the optimal portfolio; **Optuna**
> (TPE, 60 trials, 5-fold CV) tunes the LightGBM valuation model.

## Run (one command)

```bash
cd tracks/01-real-estate-valuation/app
./run.sh            # venv + deps + train if needed + serve
# open http://127.0.0.1:8000   (PORT=8123 ./run.sh to change port)
```

API docs (Swagger): http://127.0.0.1:8000/docs

## Architecture

```
Browser (Arabic RTL, frontend/app.js + style.css, no build step, no CDN)
   │  fetch JSON
FastAPI backend (backend/main.py)
   ├─ POST /describe     Arabic description -> LLM/rules -> structured
   │                     params -> same valuation + Arabic explanation
   ├─ POST /predict      LightGBM value + OR-Tools comparables blend,
   │                     80% interval, confidence grade, SHAP factors
   ├─ GET  /comparables  CP-SAT optimal evidence set (diversity constraints)
   ├─ POST /optimize     CP-SAT portfolio: max capped upside s.t. budget,
   │                     units, min area, per-city diversification
   ├─ GET  /stats        city price map, histogram, market anchors, metrics
   ├─ GET  /meta         form options + model metrics/params
   └─ GET  /health
Data layer (backend/data.py): documented cleaning, installment→cash PV
conversion (18% discount, labelled assumption).
Training (backend/train.py): Optuna TPE → LightGBM, honest 80/20 holdout,
SHAP importance → artifacts/{model.pkl,metrics.json,optuna_study.json,shap.json}
```

## Honest metrics (real holdout, n=170, asking prices ≠ sale prices)

| Metric | Ridge baseline (v2) | LightGBM + Optuna (this app) |
|---|---|---|
| MedAPE | 23.8% | **23.7%** |
| Within ±15% | 32.4% | **34.7%** |
| Within ±25% | 51.2% | **54.1%** |

Optuna best CV MedAPE 24.21% (60 trials). The model is not magic on 850
asking listings — the product value is the evidence trail: interval,
confidence grade, real comparables, SHAP, and PV conversion. Phase-2 target
≤10% MedAPE needs transaction data + geo features (see `../solution.md`).

## Optimizer guardrails (anti-self-deception)

- Listings below 50% of model fair value are excluded as likely bait/stale
  (counted and reported in `/optimize` response).
- Credited upside per listing is capped at 35% of cash cost in the CP-SAT
  objective; raw gaps above that must be verified with the seller.
- Portfolio defaults to residential types; commercial/medical only on request.
- Comparables: max 2 per compound, at least one per portal when available.

## Tests

```bash
.venv/bin/python -m pytest tests/ -q   # 7 passed (real model + real data)
```

Screenshots: `screenshots/desktop.png`, `screenshots/mobile.png`,
`screenshots/optimizer.png` (Playwright, console errors = 0).

## Example

```bash
curl -X POST http://127.0.0.1:8000/predict -H 'Content-Type: application/json' \
  -d '{"city":"New Cairo","ptype":"Apartment","area":150,"bed":3,"bath":2}'
# → value_egp 7,092,992 · 47,287 EGP/m² cash-equiv · 80% interval
#   4,472,617–11,248,567 · confidence A · 8 OR-Tools comparables
```

## Windows (one double-click)

1. Install Python 3.11+ from python.org — tick **"Add python.exe to PATH"**.
2. Download/clone the repo, open `tracks/01-real-estate-valuation/app/`.
3. Double-click **`RUN_WINDOWS.bat`** — it checks Python, creates `.venv`,
   installs requirements, trains only if `artifacts/model.pkl` is missing,
   starts the server and opens http://127.0.0.1:8000 automatically.
4. Keep the black window open while using QIMA; Ctrl+C stops it.
   Port busy? Run `set PORT=8123` in cmd, then `RUN_WINDOWS.bat`.

## Distinctive / luxury / hedonic layer + cash vs installment (2026-12-15)

- Inputs: compound vs district vs new city vs standalone; corner,
  distinctive, view (beachfront/sea/lagoon/lake/golf/park…), floor +
  total floors (Egypt sweet spot 2–4; ground/last discounted; no-elevator
  high floors heavily discounted), bahari/qibli orientation, balcony
  count/area, garden + land area, private pool/garden, roof, basement,
  maid/driver rooms, elevator, building age, maintenance, legal status,
  proximity to services/transport, noise, street width, compound
  amenities, parking, storage, land share, sea row / distance to sea.
- The 850-listing source has no corner/view/floor fields, so these are a
  separate **labelled assumption layer** (`backend/premium.py`) with
  evidence-informed percentages returned per adjustment; stacked
  multiplier bounded 0.82–1.55, **final price never capped** — North
  Coast beachfront villa example values at EGP 141.3M, New Capital villa
  EGP 51.0M. Source itself: 162 listings ≥20M, 24 ≥50M, max 340M;
  North Coast villas n=15, New Capital villas n=8 (sparse → grade C,
  widened interval, explicit warnings).
- Cash vs installment (`backend/payment.py`): down payment, delivery
  payment, maintenance deposit, years, explicit interest → nominal
  total vs present-value cash equivalent at 18% discount, financing
  premium EGP + %, monthly installment. Example above: cash 141.3M vs
  nominal installment total 243.2M (+72.1%) over 8 years, plus 8%
  maintenance deposit EGP 19.5M on top.
- Demo presets: `?demo=luxury-north-coast`, `?demo=luxury-new-capital`,
  `?demo=corner-apartment`. Tests: 13 passed.


## Open-source LLM layer (Sandbox-ready)

`POST /describe` accepts a natural Arabic property description
("شقة 150 متر في التجمع الخامس، دور تالت بحري، فيو حديقة، ناصية…").
The LLM only *understands* the description into the engine's structured
parameters (validated enums/ranges, per-field confidence, Arabic
follow-up questions for missing city/area) and writes the Arabic
explanation; pricing stays with the ensemble + OR-Tools comparables.

- Sandbox: set `QIMA_LLM_BASE_URL` + `QIMA_LLM_MODEL`
  (e.g. `Qwen3.8-27B`, `Karnak-6B-v1.0`) and `QIMA_LLM_API_KEY` if
  issued — environment only, never committed. Any OpenAI-compatible
  endpoint works (including local Ollama, keyless).
- No config: a local Egyptian-Arabic rule parser runs offline, and it
  also cross-checks explicit numbers in LLM output.
- Check mode at `GET /ai-status`. Full Arabic guide:
  `AI_ACTIVATION_AR.md`. Code: `backend/llm.py`.

<!-- incomplete-list-open-loop:v1 -->
## Incomplete-List Open Loop (owner order 2026-12-19)
Where a list/table/checklist genuinely fits, consider the empty-table
retention pattern (`skills/incomplete-list-open-loop/SKILL.md`): Frame 0
shows a titled incomplete table/list/scale with named rows, muted-readable
(topic + stakes + open question in 2s, presentation-opening and
process-first compatible); rows fill one by one on beats, strongest/verdict
row last, completed table held at the end. Adaptation here: evidence/feature board fills toward the estimate; uncertainty shown.
Declare row count + fill times in the brief/plan; every promised row paid
off, no fake/padded rows, safe-zone/168px readability, SFX or deliberate
silence per row fill. Bounded hill-climb tournament on list title, row
order, fill timing; measure stayed/VVSA, APV/completion, rewatch, share/save
vs comparable work, one variable per test. Evidence: Logan Forsyth breakdown
(8.3M -> 43.9M creator-reported repost example, not controlled proof).

<!-- hook-taxonomy-mandatory:v1 -->
## Hooks Mandatory (owner order 2026-12-20)
Every video/output here MUST pass the hook gate
(`skills/hook-taxonomy-mandatory/SKILL.md`, 36 hook types:
anticipation, fake-out, danger, curiosity gap, incomplete list,
process-first, before/after, impossible number, villain, confession,
wrong-answer, countdown, comparison, shock, question, pattern
interrupt, audio/text hooks, and more). No script/render without
declared hook: types, source scene, Frame 0, 0-4 word text, first
line, first sound, open question, stakes, partial/full payoff times.
STORY LAW: open at the MOST EXCITING scene (cold open / in medias
res), withhold its outcome, then rewind/continue and return to that
scene for payoff; never setup/greeting/logo/title/definition first.
Muted 2s: topic+stakes+question. Hill-climb 5-8 hook TYPES -> beam 3
-> blind pairwise; partial payoff ~25%, re-hook 40-60%, full payoff +
callback. Adaptation here: impossible-number/question opening toward the estimate, uncertainty shown. Truth/Arabic veto;
measure VVSA/stayed + APV/completion, predicted vs realised logged.
Evidence: Sam Foundation reel anticipation/fake-out/danger (creator
claim, lead-magnet engagement, not proof); no hook guarantees virality.
