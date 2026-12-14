# Prototype — بوصلة القرار | Decision Compass (v2, real data)

Stdlib-only Python. Proves three loops on **stored real public data**
(`../data/`, see `../data/DATA_CARD.md`): indicator explorer → transparent
scenario what-if → forecast accountability (expanding-window backtest,
zero lookahead, unit-tested).

## Run
```bash
cd prototype
python3 compass.py --list                 # 45 real series catalogue
python3 compass.py --indicator FP.CPI.TOTL.ZG
python3 compass.py --backtest FP.CPI.TOTL.ZG   # MAE/RMSE/bias, data<t only
python3 compass.py --demo                 # out/demo.html + forecast_accountability.csv
python3 compass.py --oil 20 --rates-bp 200 --egp-dep 15   # AR/EN brief (out/)
python3 -m unittest -v                    # 9 tests
```
Open `out/demo.html` in any browser (self-contained, no network).
Screenshots: `screenshots/` (demo + presentation, desktop + mobile).

## Honesty labels (by design)
- Charts: real WDI/IMF/EIA rows only; IMF 2026+ labelled projections.
- Scenario coefficients: **illustrative assumptions**, printed in every
  output; production = MoF-calibrated with intervals.
- Backtest: forecast(t) uses data < t only; errors published (inflation
  AR(1) MAE 6.12pp 2008–2025). Descriptive OLS ≠ causal elasticity;
  insignificant oil→growth relation is reported as insignificant.
