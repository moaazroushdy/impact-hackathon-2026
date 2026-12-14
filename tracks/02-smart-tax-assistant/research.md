# TAX-02 Research — Smart Tax Assistant (ITIDA Impact Hackathon 2026)

> Star counts are snapshots from search results in Dec 2026 and move daily — re-check before quoting in submission. Licenses must be re-verified in each repo's LICENSE file before adoption; model/data licenses are separate from code licenses.

## 1. Open-source projects to build on

### RAG framework / engine
| Project | URL | Stars (snapshot) | License | Reuse plan for Mizan |
|---|---|---|---|---|
| Haystack (deepset) | https://github.com/deepset-ai/haystack | ~27,200 (Dec 2026) | Apache-2.0 | **Primary choice.** Explicit, testable pipelines = auditable guardrails: retriever → citation checker → expiry filter → generator. Apache-2.0 allows commercial/government use with notice + patent grant. |
| LlamaIndex | https://github.com/run-llama/llama_index | ~53,200 (Dec 2026) | MIT | Alternative / document loaders & index abstractions. MIT: keep copyright notice. Note: project focus shifting to LlamaParse — pin version. |
| LangChain / LangGraph | https://github.com/langchain-ai/langchain | ~150,000 (Dec 2026) | MIT | Only if agentic handoff flows needed; larger surface = more audit burden. Prefer Haystack's explicit pipeline for a regulated domain. |
| RAGFlow (InfiniFlow) | https://github.com/infiniflow/ragflow | ~95,500 (Dec 2026) | Apache-2.0 | Reference/benchmark for cited RAG + layout-aware parsing; heavy stack (ES/Infinity/Redis/MySQL/MinIO) and a disruptive 1.0 rewrite — evaluate, don't adopt blindly for MVP. Check security advisories before any pilot. |

### Document ingestion (laws, decrees, ETA guides as PDF/scan)
| Project | URL | Stars | License | Reuse plan |
|---|---|---|---|---|
| Docling | https://github.com/docling-project/docling | ~70,400 (Nov 2026) | MIT | Parse official PDFs with layout/table structure → chunk by article, keep page/article metadata for citations. |
| MarkItDown (Microsoft) | https://github.com/microsoft/markitdown | ~194,700 (Nov 2026) | MIT | Quick conversion of office docs/guides to Markdown for the knowledge base. |

### Vector / hybrid search
| Project | URL | Stars | License | Reuse plan |
|---|---|---|---|---|
| Qdrant | https://github.com/qdrant/qdrant | ~35,900 (Dec 2026) | Apache-2.0 | **Primary choice.** Payload filtering is the killer feature: filter by `effective_date <= today < expiry`, law, topic, mode (external/internal) *before* ranking. Hybrid dense+sparse. Self-hosted, no data leaves ETA infra. |
| pgvector | https://github.com/pgvector/pgvector | ~23,900 (Dec 2026) | PostgreSQL License (permissive) | Alternative if ETA prefers one Postgres: vectors next to relational metadata/analytics. Keep license notice. |
| Chroma | https://github.com/chroma-core/chroma | ~29,800 (Dec 2026) | Apache-2.0 | Fast local prototyping only; Qdrant/pgvector for production filtering/audit. |

### Arabic NLP & embeddings
| Project / model | URL | Stars / note | License | Reuse plan |
|---|---|---|---|---|
| CAMeL Tools (NYU Abu Dhabi) | https://github.com/CAMeL-Lab/camel_tools | ~589 | MIT (code; data/model packages have separate terms — check each) | Arabic normalization, tokenization, dialect identification (Egyptian vs Fusha routing), morphology. Pre-processing layer before retrieval. |
| CAMeLBERT family | https://huggingface.co/CAMeL-Lab | model cards state Apache-2.0 (checked in sources Nov 2026) | Apache-2.0 per card — verify per model | Arabic classification (intent/topic routing), dialect ID. |
| BGE-M3 (BAAI / FlagEmbedding) | https://github.com/FlagOpen/FlagEmbedding | multilingual, 100+ languages, dense+sparse+ColBERT, 1024-dim | MIT (code/model — verify model card) | **Primary embedding candidate:** one model for Arabic + English queries, hybrid retrieval suits legal text (exact article numbers + semantics). Self-hostable → privacy. |
| multilingual-e5 family | https://huggingface.co/intfloat/multilingual-e5-large | widely used multilingual embeddings | MIT per card — verify | Benchmark alternative to BGE-M3 on Egyptian-dialect query set before locking. |

### Voice / scan input
| Project | URL | Stars | License | Reuse plan |
|---|---|---|---|---|
| faster-whisper | https://github.com/SYSTRAN/faster-whisper | ~27,000 (Dec 2026) | MIT | On-prem Arabic speech-to-text for voice questions + call-center mode. Check Whisper model weights license separately. |
| Tesseract OCR | https://github.com/tesseract-ocr/tesseract | mature OCR engine | Apache-2.0 | Scan/file input: extract text from photographed notices (Arabic `ara` data — check data license). Docling/PaddleOCR as alternatives to benchmark. |

**License discipline:** all primary choices are permissive (MIT / Apache-2.0 / PostgreSQL). Keep copyright + license notices, include NOTICE for Apache-2.0 components, record every model/data license separately in a `THIRD_PARTY_LICENSES.md`, and pin versions. No copyleft component is required.

## 2. Official data sources (approved-source allowlist seed)

Scope per track: tax only (not customs). Laws 5, 6, 7/2025 (Law 5 windows expired) + 148–153/2026 + 154, 155 ETA-related.

| Source | What | URL (from search results — verify before submission) |
|---|---|---|
| ETA — Law 6/2025 PDF | Simplified regime ≤ EGP 20M turnover | https://eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf |
| ETA — Law 7/2025 PDF | Procedures amendments; 100% late-charge cap (Art. 45 bis, Law 206/2020) | https://eta.gov.eg/sites/default/files/2025-02/law_no.7.of_.2025.pdf |
| ETA — Law 151/2026 PDF | Income-tax amendments | https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf |
| ETA — Law 152/2026 PDF | Dispute-settlement renewal (new requests to 31 Dec 2026) | https://eta.gov.eg/sites/default/files/2026-08/law.no_.152.of_.2026.pdf |
| ETA — MoF Decision 450/2026 | Dispute application procedure | https://eta.gov.eg/sites/default/files/2026-08/mof.qarar_.no_.450.of_.2026.pdf |
| ETA — correction notice 149/150/151 | Official Gazette 32 bis, 8 Aug 2026 corrections | https://eta.gov.eg/sites/default/files/2026-08/law.no_.149.150.151.of_.2026.retractation.pdf |
| ETA portal / e-invoicing SDK | Integration surface (website/call center readiness; no real ETA connection during competition) | https://sdk.invoicing.eta.gov.eg/start/ |
| Track page | Official requirements | impacthackathon.itida.gov.eg/tracks/TAX-02 (as given in brief) |

Laws 5/2025, 148, 149, 150, 153, 154, 155/2026: ingest from Official Gazette / eta.gov.eg originals at build time — do **not** hard-code guessed PDF URLs; the ingestion pipeline records source URL + hash + Gazette issue/date per document.

### Verified facts used (cross-checked across professional summaries, Dec 2026)
- Laws 5, 6, 7/2025 published Official Gazette 12 Feb 2025, effective 13 Feb 2025. Law 5 relief windows expired (reported closure Aug 2025).
- Law 6/2025: turnover ≤ EGP 20M; flat bands 0.4% (<500k), 0.5% (500k–<2M), 0.75% (2–<3M), 1% (3–<10M), 1.5% (10–20M); one-time ≤20% overshoot within 5 years may stay at 1.5%; exemptions (stamp, resource fee, formation/credit/mortgage/land registration, capital gains on fixed assets, dividends, withholding/advance payments); conditions incl. e-invoice/e-receipt + on-time filing; consultancy-concentration exclusion.
- Law 7/2025: late-payment/additional tax capped at 100% of principal.
- Second package: Laws 148–155/2026, Gazette 28 Jul 2026, mostly effective 29 Jul 2026 (155: 3 Aug 2026). 148 resource fee · 149 VAT · 150 procedures (temporary 8-month tax card, books) · 151 income tax (bad debt 18→12 months, 2.5% real-estate disposal, CGT/dividends, conditional settlement) · 152 disputes to 31 Dec 2026 · 153 stamp · 154 state-company profits to treasury · 155 health-insurance 0.25% deductible.
- ⚠️ Several 2026 provisions depend on executive regulations/ETA instructions still being issued — the assistant must say so and cite instruction status, never present direction as procedure.

## 3. Design implications from research
1. **Expiry is a retrieval filter, not a prompt wish** — Qdrant payload dates + status field.
2. **Egyptian dialect in, simplified Fusha out** — CAMeL normalization/dialect ID + BGE-M3 hybrid retrieval; answer-language switch (Fusha default / Egyptian optional / English).
3. **Self-host everything** (embeddings, Whisper, vector DB) → Law 151/2020 privacy, no personal data, no external API dependency.
4. **Update without rebuild** — document-level ingestion (Docling → chunk by article → upsert with validity window + version); superseded chunks tombstoned, never silently deleted (audit).
