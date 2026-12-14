# DEC-03 Decision Compass — Research

> Official requirements source: impacthackathon.itida.gov.eg/tracks/DEC-03 via search
> cache (page is JS-blocked on direct fetch — labelled). Star counts marked ~ are
> approximate (Dec 2026) — re-verify on GitHub before submission; Docling/RAGFlow/
> LightRAG/MarkItDown counts verified via search 2026-12-14.

## 1. Open-source building blocks (reuse, don't rebuild)

### Document AI / ingestion (AR/EN reports, tables, OCR)
| Project | URL | Stars | License | Reuse in Compass |
|---|---|---|---|---|
| Docling (IBM/LF AI & Data) | https://github.com/docling-project/docling | ~71.9k ✓ | MIT | PDF/Office → structured Markdown/JSON, table structure, OCR; core ingestion |
| MarkItDown (Microsoft) | https://github.com/microsoft/markitdown | ~201k ✓ | MIT | Fast fallback converter for Office/HTML |
| MinerU | https://github.com/opendatalab/MinerU | ~30k | AGPL-3.0 ⚠️ | Strong PDF layout; license review before gov deployment |
| Unstructured | https://github.com/Unstructured-IO/unstructured | ~12k | Apache-2.0 | Partitioning/chunking connectors |
| Camelot | https://github.com/camelot-dev/camelot | ~7k | MIT | MoF monthly-report table extraction QA cross-check |
| Tesseract | https://github.com/tesseract-ocr/tesseract | ~60k | Apache-2.0 | Arabic OCR (`ara` traineddata) for scanned reports |

### RAG / claim extraction / provenance
| Project | URL | Stars | License | Reuse |
|---|---|---|---|---|
| RAGFlow | https://github.com/infiniflow/ragflow | ~95k ✓ | Apache-2.0 | Deep doc understanding + cited answers; reference architecture |
| LightRAG | https://github.com/HKUDS/LightRAG | ~41k ✓ | MIT | Graph+vector retrieval for cross-report entity links |
| LlamaIndex | https://github.com/run-llama/llama_index | ~38k | MIT | Ingestion pipelines, structured extraction |
| Haystack | https://github.com/deepset-ai/haystack | ~18k | Apache-2.0 | Production RAG pipelines, evaluators |
| Qdrant | https://github.com/qdrant/qdrant | ~22k | Apache-2.0 | Vector store, payload filters (source/date/lang) |
| pgvector | https://github.com/pgvector/pgvector | ~13k | PostgreSQL | Vectors inside Postgres — simplest gov deployment |
| BGE-M3 / FlagEmbedding | https://github.com/FlagOpen/FlagEmbedding | ~10k | MIT | Multilingual AR/EN embeddings + reranker, self-hostable |

### Forecasting / scenario / econometrics
| Project | URL | Stars | License | Reuse |
|---|---|---|---|---|
| Nixtla StatsForecast | https://github.com/Nixtla/statsforecast | ~4k | Apache-2.0 | Fast ARIMA/ETS baselines for indicator nowcasts |
| Darts | https://github.com/unit8co/darts | ~8k | Apache-2.0 | Unified forecasting API + backtesting |
| Prophet | https://github.com/facebook/prophet | ~19k | MIT | Interpretable trend/seasonality for monthly fiscal series |
| statsmodels | https://github.com/statsmodels/statsmodels | ~10k | BSD-3 | VAR/elasticity estimation for sensitivity coefficients |
| PyMC | https://github.com/pymc-devs/pymc | ~9k | Apache-2.0 | Bayesian uncertainty intervals on scenario outputs |

### Dashboards / briefs
| Project | URL | Stars | License | Reuse |
|---|---|---|---|---|
| Apache Superset | https://github.com/apache/superset | ~64k | Apache-2.0 | Indicator dashboards AR/EN (RTL checks needed) |
| Metabase | https://github.com/metabase/metabase | ~38k | AGPL-3.0 ⚠️ | Fast BI; license review |
| Evidence | https://github.com/evidence-dev/evidence | ~5k | MIT | SQL+Markdown briefs as code — auditable reports |
| ECharts | https://github.com/apache/echarts | ~62k | Apache-2.0 | RTL-friendly charts in custom brief UI |

**License rule for government deployment:** prefer MIT/Apache-2.0/BSD; AGPL
(MinerU, Metabase) only after legal review or as isolated service.

## 2. Real public data sources (government + international only, per track)
| Source | URL | Access | What Compass takes |
|---|---|---|---|
| MoF monthly financial report | https://mof.gov.eg | Public PDFs | **Authoritative** budget/debt/deficit indicators (track's core data) |
| World Bank WDI API | https://api.worldbank.org/v2/country/EGY/indicator/NY.GDP.MKTP.KD.ZG?format=json | Free API, no key | GDP, inflation, FX, reserves (prototype uses this live) |
| IMF data / WEO | https://www.imf.org/en/Data | Public downloads/API | WEO forecasts, Article IV, fiscal monitor — forecast-vs-actual inputs |
| IMF eLibrary / reports | https://www.imf.org/en/Publications | Public PDFs | Claim/forecast extraction corpus |
| World Bank Egypt reports | https://www.worldbank.org/en/country/egypt | Public PDFs | Egypt Economic Monitor etc. |
| CAPMAS | https://www.capmas.gov.eg | Public releases | CPI, trade, labour — local ground truth |
| Central Bank of Egypt | https://www.cbe.org.eg | Public statistics | Rates, reserves, external debt, BoP |
| Ministry of Planning | https://mped.gov.eg | Public | Growth/investment plans vs actuals |
| IDSC | https://www.idsc.gov.eg | Public | Policy briefs, indicators |
| UN Comtrade | https://comtradeapi.un.org | Free API (key) | Commodity/trade exposure for oil/food shocks |
| FRED (Fed) | https://fred.stlouisfed.org | Free API (key) | Global rates, oil (Brent/WTI), dollar index |
| EIA open data | https://www.eia.gov/opendata | Free API (key) | Oil/gas prices & outlooks |

### Verified live finding (2026-12-14, prototype run)
World Bank API returned real Egypt values (2025: GDP growth 4.39%, inflation
14.07%, EGP/USD 49.23, reserves 4.36 months of imports) **but the cash surplus/deficit %GDP series returned no Egypt values in WDI** (central-gov debt series stale — latest Egypt value 2007) — exactly the
"gap detection" the track asks for, and proof MoF's monthly report must be the
authoritative fiscal source, with international data as cross-check, not substitute.

## 3. What NOT to build
Generic chatbot over PDFs (no provenance, no forecast accountability); black-box
forecasts without assumptions; dashboards that duplicate MoF publications without
the claim→actual→scenario loop. The differentiator is institutional memory +
forecast accountability + transparent sensitivities.
