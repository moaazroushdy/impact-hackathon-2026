# Executive Summary — MIZAN ميزان (one page)
**Ask:** select MIZAN for Phase 2. **Promise:** a tax assistant that would rather stay silent than invent a rule.

| | |
|---|---|
| Problem | Rules changed twice in 18 months (Laws 5/6/7-2025; 148–155/2026 + official correction). Law 5 expired 12 Aug 2025; dispute applications close **31 Dec 2026** — 17 days after 14 Dec. Generic chatbots present expired rules as live. |
| Solution | Egyptian-dialect Q&A grounded only in tiered approved sources; every answer = law + article + effective date + validity status + link + disclaimer. No source → decline/clarify/escalate with summary. |
| Innovation | Citation-or-silence gate · expiry engine (validity filtered before retrieval ranking) · deterministic eligibility/estimate (LLM never computes tax) · dialect-first · privacy by design · external+internal modes, one KB. |
| Proof today | 6 official ETA PDFs (2.87 MB, hashed) · 35 cited chunks · deadline engine · eligibility checker · 42/42 eval · 8/8 unit tests · interactive keynote with live demo widgets. |
| Stack | Haystack 27.2k★ Apache-2.0 · Qdrant 36.0k★ Apache-2.0 · BGE-M3 (FlagEmbedding 12.4k★ MIT) · CAMeL Tools MIT · Docling 71.9k★ MIT — verified 14 Dec 2026. Self-hosted. |
| Impact KPIs | 100% cited answers · 0 hallucinated rules in red-team set · ≥95% correct declines · 100% expiry-warning recall · KB publish→answerable <1h · 0 PII stored. |
| Phase 2 | 10 Jan–4 Feb 2027: MVP (voice/file input, dashboard, internal mode, KB-update demo) + 5-min video + technical report. |
| Sustainability | ETA pilot: implementation + annual knowledge-operations/SLA. Open core, low lock-in. No citizen fees. |
| Honest limits | Tier-3 chunks await official PDFs; Decision 450/2026 needs Arabic OCR; eval is author-written; no real ETA integration during competition. |

**Memorable line:** «مصدرٌ أو صمت — والموعد لا ينتظر.» Citation or silence — and the deadline won't wait.
