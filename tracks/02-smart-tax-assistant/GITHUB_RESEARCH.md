# GITHUB_RESEARCH — verified 2026-12-14 via GitHub API (stars move daily)

| Repo | Stars | Licence (API) | Last push | Role in MIZAN | Verdict |
|---|---:|---|---|---|---|
| microsoft/markitdown | 201,689 | MIT | 2026-12-14 | Office-doc → Markdown ingestion | Adopt (utility) |
| langchain-ai/langchain | 150,773 | MIT | 2026-12-14 | Agent framework | Reject for core: surface/audit burden in regulated domain |
| infiniflow/ragflow | 95,531 | Apache-2.0 | 2026-12-14 | Cited-RAG reference | Benchmark only: heavy stack |
| tesseract-ocr/tesseract | 77,918 | Apache-2.0 | 2026-12-14 | Arabic OCR for scans (Decision 450) | Adopt |
| docling-project/docling | 71,940 | MIT | 2026-12-14 | Layout-aware PDF parsing, article chunking | **Adopt** |
| run-llama/llama_index | 53,258 | MIT | 2026-12-12 | Loaders/index abstractions | Alternative |
| qdrant/qdrant | 36,035 | Apache-2.0 | 2026-12-14 | Hybrid search + payload validity filters | **Adopt (core)** |
| chroma-core/chroma | 29,880 | Apache-2.0 | 2026-12-11 | Local prototyping | Dev only |
| SYSTRAN/faster-whisper | 27,495 | MIT | 2026-11-25 | On-prem Arabic speech-to-text | Adopt (Phase 2) |
| deepset-ai/haystack | 27,227 | Apache-2.0 | 2026-12-11 | Explicit auditable RAG pipelines | **Adopt (core)** |
| pgvector/pgvector | 24,021 | NOASSERTION* | 2026-12-11 | Vectors inside Postgres | Alternative (*verify LICENSE file; PostgreSQL licence) |
| unstructured-IO/unstructured | 15,918 | Apache-2.0 | 2026-12-12 | Document partitioning | Alternative to Docling |
| FlagOpen/FlagEmbedding | 12,421 | MIT | 2026-10-27 | BGE-M3 multilingual embeddings (dense+sparse) | **Adopt (core)** |
| CAMeL-Lab/camel_tools | 603 | MIT | 2026-10-14 | Arabic normalisation, dialect ID (NYU Abu Dhabi) | **Adopt** — small stars, right tool; data packages have separate terms |

## Why this stack wins for a tax authority
1. **Auditability over magic:** Haystack pipelines are explicit graphs — retriever → validity filter →
   citation gate → generator — each step unit-testable, which is exactly the citation-or-silence contract.
2. **Expiry as a database filter, not a prompt:** Qdrant payload filters (`effective<=today<expiry`,
   tier, topic, mode) run *before* ranking; an expired law cannot be retrieved as live advice.
3. **Arabic + English in one index:** BGE-M3 hybrid dense+sparse handles dialect paraphrase and exact
   article numbers («مادة 45 مكررًا») in one model, self-hosted → no citizen text leaves ETA infra.
4. **Dialect layer:** CAMeL Tools normalisation/dialect ID routes Egyptian input; the prototype already
   proves a synonym-expansion version of this with stdlib only.
5. **All permissive licences** (MIT/Apache-2.0): government/commercial use with notices; keep
   THIRD_PARTY_LICENSES.md, pin versions, verify model/data licences separately (Whisper weights,
   CAMeL data, BGE-M3 model card).

Prototype today is deliberately dependency-free (stdlib TF-IDF over the real corpus) so judges can run it
anywhere; production swaps retriever/generator behind the same contract and eval set.
