# ميزان MIZAN — المساعد الضريبي الموثّق
### Citation or Silence: an assistant that would rather say "I don't know" than invent a tax rule

**Track:** TAX-02 Smart Tax Assistant · ITIDA Impact Hackathon 2026 (public finance)
**One line:** Ask in Egyptian dialect, get a simplified-Fusha answer **only** from approved ETA sources — with citation, effective date, expiry warning, and a human one tap away. No citation → no answer.

---

## 1. Problem & users
Tax facilitation only works if people understand it in time. Today: laws 5/6/7-2025 + 148–155/2026 changed the rules twice in 18 months; windows expire (Law 5 already closed; dispute committees close 31 Dec 2026); generic chatbots hallucinate rates and deadlines; call centers repeat the same questions; staff need the same source of truth internally.

| User | Pain | Mizan answer |
|---|---|---|
| Small business / freelancer (≤20M EGP) | "Am I in the simplified system? What will I pay?" | Eligibility checker + illustrative estimate + next steps |
| Taxpayer with old dispute/liability | "Is the settlement still open?" | Expiry engine: live / closing / expired, with date |
| Foreign investor | English, reliable, citable | English mode, same citations |
| ETA call-center / front-desk staff | Repetitive questions, inconsistent answers | Internal mode: same KB + conversation summary handoff |
| ETA management | "What are people actually asking?" | Frequent-question dashboard → fix guidance, not just answers |

## 2. Differentiation — why this wins vs a generic chatbot
1. **Citation-or-silence contract:** generation is blocked unless retrieved chunks pass source-allowlist + validity-window + confidence gates. Decline/clarify/escalate is a feature, demoed live.
2. **Expiry engine:** every facilitation is a dated object (effective → expiry → status). Law 5 answers start with ⚠️ EXPIRED; Law 152 answers count down to 31 Dec 2026.
3. **Decision tools, not just chat:** deterministic eligibility decision tree + illustrative estimate bands (labelled, disclaimed) — the LLM never computes tax.
4. **Egyptian-dialect-first:** dialect input → simplified Fusha default (Egyptian optional, English for investors), voice/file/scan input.
5. **Privacy by architecture:** no national ID / tax-reg number requested or stored; PII guard rejects identifiers; self-hosted open models; Law 151/2020.
6. **Two modes, one truth:** external (taxpayers/investors) + internal (staff support) share one versioned KB; internal sees source chunks + confidence.
7. **Knowledge updates without rebuild:** publish a law/decree → ingest → chunk by article → upsert with validity window → live. Superseded text tombstoned for audit.

## 3. Architecture
```
INPUT  text (EG dialect/EN) · voice (faster-whisper) · file/scan (Docling/Tesseract OCR)
  → PII guard (reject ID/tax-reg patterns) → CAMeL normalize + dialect/language ID
  → intent router ─┬─ eligibility/estimate → DETERMINISTIC decision tree (no LLM math)
                   ├─ deadline/status → EXPIRY ENGINE (dated facilitation registry)
                   └─ question → HYBRID RETRIEVAL (BGE-M3 dense+sparse, Qdrant)
                        filters: allowlisted source · effective≤today<expiry · mode · topic
                     → confidence gate ──fail──► decline + clarify + escalate w/ summary
                     → grounded generation (open pretrained LLM, self-hosted)
                        every claim bound to chunk id → citation + effective date rendered
                     → disclaimer + 3 follow-ups + human handoff button
ANALYTICS  anonymized question clusters → frequent-question dashboard (no personal data)
KB OPS     ETA editor uploads law/decree/guide → Docling parse → article chunks
           → metadata (law, article, effective, expiry, status, source URL, hash)
           → human approval → upsert (no rebuild) · version + tombstone old
INTEGRATION-READY  REST/widget embed for ETA website · call-center assist API
           (no connection to real ETA systems during competition)
```
Stack (all permissive OSS, see research.md): Haystack pipelines · Qdrant (payload-filtered hybrid search) · BGE-M3 embeddings · CAMeL Tools · Docling · faster-whisper · self-hosted open LLM. Prototype in this folder proves the contract with stdlib TF-IDF.

**Guardrails:** source allowlist only · citation per answer + effective date · expiry warning · "not a binding ruling" disclaimer · uncovered → decline/clarify/escalate with conversation summary · tax scope only (customs declined politely) · indicative estimates labelled illustrative.

## 4. MVP scope (Phase 2: 10 Jan – 4 Feb 2027)
**In:** KB = Laws 5/6/7-2025 + 148–155/2026 (+ key decrees/guides) article-chunked with validity metadata · EG-dialect text Q&A (Fusha/EG/EN answers) · eligibility checker + illustrative estimate · expiry warnings · decline/escalate + summary · 3 follow-ups · voice input · frequent-question dashboard · internal mode (chunk/confidence view) · KB update demo (add a decree live).
**Out:** real ETA system integration · personal accounts/data · binding rulings · customs · payments/filing.
**Deliverables:** working MVP + 5-min video + technical report.

## 5. Demo script (5 minutes)
1. **Hook (0:00):** "هل لسه أقدر أستفيد من قانون 5؟" → ⚠️ EXPIRED + live alternative (Law 152, deadline countdown). *A generic chatbot would have said yes.*
2. **Eligibility (1:00):** "مشروعي 4 مليون، هدفع كام؟" → decision tree → 1% band → illustrative 40,000 EGP + conditions + citation.
3. **English investor (2:00):** "What is the cap on late-payment charges?" → 100% cap, Law 7/2025 citation + effective date.
4. **Silence (3:00):** out-of-scope/customs question → decline + clarify + escalation summary for officer.
5. **Update live (3:45):** upload a new decree PDF → ask about it → cited answer. No rebuild.
6. **Dashboard (4:30):** top questions this week → "ETA fixes guidance where citizens actually struggle." Close: *Citation or Silence.*

## 6. KPIs
| KPI | Target (pilot) |
|---|---|
| Answers with valid citation + effective date | 100% (contract) |
| Hallucinated rule in red-team set (200 Q) | 0 |
| Correct decline on uncovered/out-of-scope | ≥95% |
| Expiry-warning recall (expired/closing items) | 100% |
| Eligibility-checker accuracy vs expert labels | ≥98% |
| First-contact resolution (external) / AHT reduction (call center) | measure in pilot; report honestly |
| KB update: publish → answerable | < 1 hour, no rebuild |
| PII stored | 0 |

## 7. Risks & mitigations
| Risk | Mitigation |
|---|---|
| Hallucination / wrong rate | Citation-or-silence gate; deterministic calculators; red-team eval set; human approval of KB |
| Law changes / instructions pending | Validity windows + status field; "instruction pending" label; editor workflow |
| Dialect misunderstanding | CAMeL normalization, dialect query test set, clarification path |
| Privacy (Law 151/2020) | No personal data by design; PII guard; self-hosted models; anonymized analytics |
| Over-trust ("the bot said…") | Disclaimer every answer; escalate path; no binding-ruling language |
| Scope creep to customs/personal cases | Router declines + redirects; internal mode for staff judgement |

## 8. Contract / sustainability model
Phase 1 concept → Phase 2 MVP. Post-hackathon: pilot with ETA (website widget + call-center assist), priced as implementation + annual KB-operations/support (editor training, eval reporting, model updates) — **not** per-answer rent on citizens. Open-source core keeps lock-in low and audit high; revenue = integration, Arabic legal-KB curation, SLA. Team needs: ML/RAG engineer, Arabic NLP, tax-domain reviewer (KB approval), product/UX, DevOps/security.

## 9. Evaluation fit (Phase 1)
- **Impact 30:** facilitation uptake, fewer missed deadlines, call-center deflection, investor clarity.
- **Innovation 20:** citation-or-silence + expiry engine + deterministic decision tools (not a wrapper chatbot).
- **Technical 20:** hybrid retrieval with validity filtering, dialect pipeline, update-without-rebuild, eval harness.
- **Feasibility 15:** permissive OSS stack, self-hosted, prototype already runnable, no ETA integration needed to prove value.
- **Team/sustainability 15:** KB-ops model + pilot path; roles above.

---
## v2 upgrade (2026-12-14) — what changed
Real corpus in `data/` (6 official ETA PDFs, 35 tiered chunks, DATA_CARD.md), prototype rewritten on
that corpus with eval (42/42) + unit tests (8/8), GITHUB_RESEARCH.md verified via GitHub API,
legendary interactive presentation rebuilt, submission pack added. Corrections: Law 6/2025 effective
1 Mar 2025 (Art.16); Law 5 last day 12 Aug 2025; Decision 420/2025 forms (1/10),(1/11),(20).
