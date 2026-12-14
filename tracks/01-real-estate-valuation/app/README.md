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
