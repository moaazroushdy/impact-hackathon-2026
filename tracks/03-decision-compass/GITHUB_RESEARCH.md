# GITHUB_RESEARCH — Decision Compass (verified 2026-12-14 via GitHub API)

Stars/license/activity below are **live API values**, not approximations (previous research.md used ~estimates — superseded).
License rule for government deployment: prefer MIT/Apache-2.0/BSD; NOASSERTION = API could not classify — legal review before adoption, never assume.

| Repo | Stars | License (API) | Last push | Role in Compass | Decision |
|---|---:|---|---|---|---|
| [microsoft/markitdown](https://github.com/microsoft/markitdown) | 201,690 | MIT | 2026-12-14 | Fast fallback converter | ADOPT |
| [infiniflow/ragflow](https://github.com/infiniflow/ragflow) | 95,532 | Apache-2.0 | 2026-12-14 | Cited-answer RAG reference architecture | REFERENCE / pilot |
| [opendatalab/MinerU](https://github.com/opendatalab/MinerU) | 85,179 | NOASSERTION | 2026-12-14 | Strong layout parsing | EVALUATE — license NOASSERTION via API; verify custom terms before gov use |
| [tesseract-ocr/tesseract](https://github.com/tesseract-ocr/tesseract) | 77,918 | Apache-2.0 | 2026-12-14 | Arabic OCR (ara) | ADOPT |
| [apache/superset](https://github.com/apache/superset) | 75,918 | Apache-2.0 | 2026-12-14 | Indicator dashboards | ADOPT (RTL check) |
| [docling-project/docling](https://github.com/docling-project/docling) | 71,940 | MIT | 2026-12-14 | Ingestion core: PDF/Office→structured, tables, OCR | ADOPT |
| [apache/echarts](https://github.com/apache/echarts) | 67,943 | Apache-2.0 | 2026-12-10 | RTL-friendly charts in brief UI | ADOPT |
| [run-llama/llama_index](https://github.com/run-llama/llama_index) | 53,258 | MIT | 2026-12-12 | Structured extraction pipelines | ADOPT |
| [microsoft/qlib](https://github.com/microsoft/qlib) | 51,067 | MIT | 2026-12-09 | Quant research platform — finance-market oriented | REJECT for fiscal core (wrong domain fit) |
| [streamlit/streamlit](https://github.com/streamlit/streamlit) | 46,757 | Apache-2.0 | 2026-12-14 | Fast analyst prototype UI | PROTOTYPE only |
| [duckdb/duckdb](https://github.com/duckdb/duckdb) | 43,988 | MIT | 2026-12-14 | Embedded analytics over CSV/Parquet | ADOPT |
| [HKUDS/LightRAG](https://github.com/HKUDS/LightRAG) | 41,168 | MIT | 2026-12-13 | Graph+vector cross-report links | PILOT |
| [pola-rs/polars](https://github.com/pola-rs/polars) | 40,843 | MIT | 2026-12-14 | Fast dataframes for ingestion ETL | ADOPT |
| [qdrant/qdrant](https://github.com/qdrant/qdrant) | 36,035 | Apache-2.0 | 2026-12-14 | Vector store w/ payload filters | ADOPT if scale needs |
| [deepset-ai/haystack](https://github.com/deepset-ai/haystack) | 27,227 | Apache-2.0 | 2026-12-11 | Production RAG + evaluators | ALTERNATIVE |
| [pgvector/pgvector](https://github.com/pgvector/pgvector) | 24,021 | NOASSERTION | 2026-12-11 | Vectors inside Postgres — simplest gov deploy | ADOPT (default) |
| [facebook/prophet](https://github.com/meta/prophet) | 20,548 | MIT | 2026-12-07 | Interpretable monthly fiscal seasonality | OPTIONAL |
| [plotly/plotly.py](https://github.com/plotly/plotly.py) | 18,983 | MIT | 2026-12-11 | Interactive charts | ALTERNATIVE to ECharts |
| [Unstructured-IO/unstructured](https://github.com/Unstructured-IO/unstructured) | 15,918 | Apache-2.0 | 2026-12-12 | Partitioning connectors | OPTIONAL |
| [FlagOpen/FlagEmbedding](https://github.com/FlagOpen/FlagEmbedding) | 12,421 | MIT | 2026-10-27 | BGE-M3 AR/EN embeddings+reranker, self-host | ADOPT |
| [statsmodels/statsmodels](https://github.com/statsmodels/statsmodels) | 11,806 | BSD-3-Clause | 2026-12-14 | VAR / elasticity estimation | ADOPT |
| [sktime/sktime](https://github.com/sktime/sktime) | 10,128 | BSD-3-Clause | 2026-12-14 | Forecasting evaluation framework | ALTERNATIVE |
| [pymc-devs/pymc](https://github.com/pymc-devs/pymc) | 9,883 | NOASSERTION | 2026-12-12 | Bayesian uncertainty intervals | PILOT — API license NOASSERTION; upstream is Apache-2.0, verify |
| [unit8co/darts](https://github.com/unit8co/darts) | 9,621 | Apache-2.0 | 2026-12-04 | Unified forecasting + backtesting API | ADOPT (backtest harness) |
| [evidence-dev/evidence](https://github.com/evidence-dev/evidence) | 7,193 | MIT | 2026-12-13 | SQL+Markdown auditable briefs-as-code | PILOT |
| [Nixtla/statsforecast](https://github.com/Nixtla/statsforecast) | 5,024 | Apache-2.0 | 2026-12-12 | Fast ARIMA/ETS baselines + intervals | ADOPT |
| [camelot-dev/camelot](https://github.com/camelot-dev/camelot) | 3,864 | MIT | 2026-12-12 | MoF table extraction QA cross-check | ADOPT (QA) |
| [Nixtla/mlforecast](https://github.com/Nixtla/mlforecast) | 1,316 | Apache-2.0 | 2026-12-10 | ML forecasting w/ exogenous vars | PILOT |

## Architecture decision (what we actually build on)

**Adopt:** Docling + Tesseract(ara) ingestion → LlamaIndex structured claim extraction (frozen JSON schema, quote-grounded) → Postgres+pgvector claim store + DuckDB/Polars indicator store → StatsForecast/Darts baselines + statsmodels elasticities, every model expanding-window backtested (see prototype/analytics.py) → ECharts/Superset dashboards, Evidence-style briefs-as-code. BGE-M3 embeddings self-hosted (Arabic quality, no data leaves).
**Reference, not dependency:** RAGFlow (cited answers), LightRAG (graph links) — pilot in Phase 2, adopt only if they beat the pgvector baseline on a labelled Arabic claim-extraction test set.
**Rejected / gated:** Qlib (market-quant domain mismatch), MinerU + Metabase-class AGPL/custom licenses (gov legal review), Prophet as core (weak with structural breaks — Egypt 2016/2022/2024 floats; baselines + AR/VAR with intervals are more honest).
**Attribution:** all components retain upstream licenses/notices; Compass code is the integration, schemas, Arabic tuning and accountability loop — that is the IP, not the libraries.

## Forecasting honesty contract
No model ships without: expanding-window backtest (data < t only), MAE/RMSE/bias published, interval coverage measured, and a forecast-vs-actual log entry created at prediction time. Prototype already enforces this (test_backtest_no_lookahead).
