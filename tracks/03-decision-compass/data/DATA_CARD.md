# DATA_CARD — Decision Compass real data (retrieved 2026-12-14)

No invented numbers anywhere in this track. Every figure in the demo,
presentation and submission traces to a row in this folder or is labelled
**illustrative assumption** / **secondary reporting** below.

## What we hold (counts verified from files, 2026-12-14)

| File | Source | Rows | Coverage |
|---|---|---:|---|
| `egypt_wdi_full.csv.gz` | World Bank WDI bulk CSV (EGY) | 25,136 | **1,368 indicators** with Egypt data, 2000–2025 (856 with ≥20 obs; 814 updated ≥2024) |
| `egypt_wdi_catalogue.csv` | derived from above | 1,368 | per-indicator n / first / last / latest |
| `egypt_worldbank.csv/.json` | WDI, 36 selected macro-fiscal indicators | 800 | mostly 2000–2025 (26 yrs) |
| `peers_worldbank.csv/.json` | WDI MAR/JOR/TUN/EGY, 4 indicators | 414 | 2000–2025 |
| `egypt_imf_weo.csv/.json` | IMF WEO via official SDMX API | 282 | 9 codes, 2000–2031 (2026+ = IMF projections) |
| `global_energy_eia.csv/.json` | EIA Brent annual (RBRTE) | 26 | 2000–2025, release 9 Dec 2026 |
| `github_verified.json` | GitHub API, 28 repos | 28 | stars/license/pushed_at, 2026-12-14 |
| `fetch_log.json` | fetch audit trail | — | every attempt, error, gap |

Reproduce: `python3 fetch_data.py` then `python3 fetch_supplement.py`
(stdlib only, no API keys). WDI bulk endpoint is the same database as the
per-indicator JSON API (which timed out repeatedly this session — logged).

## Sources, licenses, vintage

- **World Bank WDI** — `api.worldbank.org/v2/en/country/<ISO3>?downloadformat=csv`,
  CC BY 4.0, file header "Last Updated Date 2026-11-11". Egypt national
  accounts are **fiscal-year based (FY ends 30 June)** per WDI country
  metadata — Compass labels this; mixing FY/CY silently is a known trap.
- **IMF WEO** — `api.imf.org/external/sdmx/2.1/data/WEO/EGY.<code>`,
  Oct-2026 vintage (SDMX UPDATE_DATE 2026-10-13), IMF data terms with
  attribution. DataMapper API returned **403** on every attempt (logged);
  SDMX is the official alternative. **2026–2031 are projections**, never
  used as actuals in backtests. LUR ends 2025.
- **EIA Brent** — public domain (US gov). FRED fredgraph timed out on 6+
  attempts (logged); US-10Y/dollar series are Phase-2 pending, not faked.
- **CBE / CAPMAS / MoF** — no bulk API pulled this session. Current-release
  figures used in narrative are **secondary reporting of official releases**,
  cited as such, never merged into series: CBE net reserves $57.57bn end-Nov
  2026 (CBE release 8 Dec 2026, via press); urban inflation 14.3% Nov 2026
  (CAPMAS via press); MoF monthly report Q1 FY2025/26 deficit 2.5% of GDP,
  interest EGP 695bn (MoF report via press). Phase 2 ingests the primary
  PDFs (MoF monthly report is the authoritative fiscal source).

## Gaps found honestly (the product's reason to exist)

1. **WDI cash surplus/deficit (GC.BAL.CASH.GD.ZS): zero Egypt values 2000+.**
2. **WDI central-gov debt: one value only — 85.8% of GDP in 2007.**
   (IMF general-gov gross debt is current: 86.8% 2025, 84.0% proj. 2026.)
3. **WDI revenue/expense/tax/interest: end 2015.** Education spend ends 2008.
4. Energy imports flip sign: **−23.2% of energy use (2000, net exporter) →
   +26.4% (2024, net importer)** — Egypt's oil-shock exposure inverted;
   any scenario coefficient from the exporter era is wrong today.
5. Remittances 11.4% of GDP (2025) vs FDI spike 12.0% (2024, Ras El-Hekma
   era) falling to 4.2% (2025) — one-off vs recurring flows must not be
   averaged together. Compass tags them.

## Key latest actuals (2025 unless noted, from rows above)

GDP growth 4.39% · inflation 14.07% (peak 33.88% 2023) · EGP/USD 49.23 ·
reserves 4.36 months imports · current account −3.82% GDP · external debt
47.0% GNI · remittances 11.37% GDP · fuel imports 21.4% of merchandise
imports · food imports 19.1% · lending rate 24.3% (2024) · unemployment
6.78% · population 118.4m · IMF gov debt 86.8% GDP, net lending −6.6% GDP ·
Brent $69.14/bbl annual avg.

## Derived analytics (methods + honesty)

- **Backtest** (`prototype/analytics.py`): expanding window, forecast(t)
  uses data < t only, coefficients refit per window, unit-tested against
  lookahead. 2008–2025, n=18: growth AR(1) MAE 1.16pp best; inflation
  AR(1) MAE 6.12pp, bias −1.49pp — simple models systematically under-
  forecast Egyptian inflation shocks. Published, not hidden.
- **Descriptive OLS** (not causal): inflation ~ EGP depreciation slope
  0.28pp per 1% (R²=0.56, n=25); lag-1 slope 0.18 (R²=0.23). Growth ~
  Brent change: slope ≈0.01, R²=0.03, t=0.86 — **insignificant; Compass
  refuses to invent an oil-growth elasticity from it.**
- **Scenario coefficients** in the prototype remain **illustrative** until
  calibrated with MoF on primary fiscal data; they are printed in every
  output. The estimation path (statsmodels VAR/elasticities + PyMC
  intervals) is specified in solution.md / GITHUB_RESEARCH.md.
