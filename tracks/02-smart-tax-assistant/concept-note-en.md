# Concept Note — MIZAN | The Verified Tax Assistant: "Citation or Silence"
**Track:** TAX-02 Smart Tax Assistant — ITIDA Impact Hackathon 2026 (public finance)

**Problem, dated:** Two legislative packages changed the rules twice in 18 months: Laws 5, 6, 7/2025
(Official Gazette 12 Feb 2025), then Laws 148–154/2026 (28 Jul 2026, effective 29 Jul) and Law 155
(3 Aug 2026) — plus an official correction on 8 Aug 2026. Some windows already closed (Law 5: last
day 12 Aug 2025); another closes days after this competition (new dispute-settlement applications
until 31 Dec 2026, Law 152). Citizens ask in Egyptian dialect; a generic chatbot may invent a rate
or deadline with confidence; call centres repeat the same answers. The risk is not missing
information — it is expired information presented as live.

**Solution:** An assistant answering Egyptian-dialect questions (simplified Fusha; English for
investors) **only** from tiered approved sources: official text, ETA announcement, labelled
professional summary. Every answer carries law, article, effective date, validity status, source
link, and a not-a-binding-ruling disclaimer. No source → polite silence + clarification + human
escalation with a conversation summary. Never a guess.

**Differentiation:** (1) Citation-or-silence as a software gate before generation, not a prompt wish.
(2) Expiry engine: every facilitation is a dated object (effective/expiry/status/countdown) filtered
in the vector DB before ranking. (3) Deterministic decision tools: simplified-regime eligibility
(≤EGP 20M, Law 6 Arts.1,3,4,5,10) + labelled illustrative estimate — the LLM never computes tax.
(4) Privacy by design: no national ID / tax registration number (Law 151/2020), self-hosted open
models. (5) Two modes, one knowledge base: external taxpayers/investors, internal ETA staff with
chunk/confidence view. (6) Knowledge updates without rebuild + frequent-question dashboard that fixes
guidance, not just answers.

**Evidence, not promises:** Runnable prototype today on a real corpus: 6 official ETA PDFs (2.87 MB,
SHA-256 hashed), 35 chunks cited by article and date, deadline engine, eligibility checker, and a
42-question eval set (dialect/English/out-of-scope/PII) scoring 42/42 plus 8 unit tests — with limits
stated: eval questions are author-written; independent validation is a Phase-2 step.

**Impact, feasibility, sustainability:** Higher facilitation uptake before deadlines lapse, fewer
repetitive enquiries, consistent auditable answers. Permissively licensed OSS, stars/licences verified
14 Dec 2026 (Haystack, Qdrant, BGE-M3, CAMeL Tools, Docling). Phase 2 (10 Jan–4 Feb 2027): MVP +
5-minute video + technical report. Then an ETA pilot (website widget + call-centre assist) priced as
implementation + knowledge operations — never a per-citizen fee.
