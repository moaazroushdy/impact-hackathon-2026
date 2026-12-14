# Prototype — بوصلة القرار | Decision Compass

Stdlib-only Python demo (no pip installs). It proves the three core loops:
real-data fetch-or-labelled-fallback → transparent scenario math → AR/EN brief.

## Run
```bash
cd prototype
python3 compass.py                      # tries real World Bank API, falls back labelled
python3 compass.py --oil 20 --rates-bp 200 --egp-dep 15
python3 compass.py --offline            # force labelled cached sample
python3 -m unittest -v                  # smoke tests
```
Outputs in `out/`: `brief.md`, `brief.html` (RTL), `scenario.json`
(source label + shocks + every assumption coefficient).

## Honesty labels (by design)
- Data source line always says REAL API (with URL + date) or FALLBACK cached sample.
- Scenario coefficients are **illustrative assumptions**, printed in the brief and
  JSON — in production they are calibrated with MoF and shown with confidence intervals.
- Indicators: GDP growth, CPI inflation, central-gov debt %GDP, cash balance %GDP,
  EGP/USD, reserves in months of imports (World Bank WDI codes in `compass.py`).
