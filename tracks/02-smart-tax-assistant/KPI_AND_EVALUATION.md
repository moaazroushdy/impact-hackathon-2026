# KPI plan mapped to evaluation weights
| Weight | Criterion | What judges see | KPI + target | How measured |
|---:|---|---|---|---|
| 30 | Impact | Expired-law trap demo; 17-day countdown; dialect access | Facilitation uptake before expiry (pilot); first-contact resolution; call-centre AHT | Pilot A/B vs static FAQ; anonymised question clusters |
| 20 | Innovation | Citation-or-silence gate, expiry engine, deterministic tools | 100% answers cited; 0 invented rules in 200-Q red team; ≥95% correct decline | Eval harness (42-Q seed today → 200-Q held-out Phase 2, expert-labelled) |
| 20 | Technical | Real corpus, tiered sources, validity-filtered hybrid retrieval design | Retrieval top-1 accuracy; expiry-warning recall 100%; p95 latency <2s text | Eval set + load test; chunk-level audit log |
| 15 | Feasibility | Runnable stdlib prototype; permissive OSS; no ETA integration needed | KB publish→answerable <1h; run-anywhere demo; pinned licences | Timed update drill in demo video |
| 15 | Team/sustainability | Roles + KB-ops contract model | Editor workflow staffed; eval report monthly; SLA | Pilot contract milestones |

## Budget (Phase 2 + pilot, indicative — labelled estimates, EGP)
| Item | Phase 2 (4 wks) | Pilot year |
|---|---:|---:|
| Team time (ML/RAG, Arabic NLP, tax reviewer, UX, DevOps) | in-kind / prize-funded | 1.8–2.6M |
| GPU/hosting (self-hosted embeddings+LLM, Qdrant) | 15–30k cloud burst | 360–600k |
| Data ops (official-text acquisition, OCR, expert labelling 200 Q) | 20–40k | 150–250k |
| Security/privacy review (Law 151/2020) | — | 100–200k |
| **Total** | **≈35–70k + team** | **≈2.4–3.7M** |
Revenue: implementation fee + annual KB-operations/support. No per-answer citizen charge.

## Risks / IP / privacy
| Risk | Mitigation |
|---|---|
| Hallucinated rate/deadline | Gate before generation; deterministic calculators; red-team eval; human KB approval |
| Law changes / pending regulations | Validity windows + status + «instruction pending» label; correction-notice ingestion (8 Aug 2026 case) |
| Dialect misunderstanding | CAMeL normalisation + dialect eval set + clarification path |
| Privacy (Law 151/2020) | No ID/tax-reg requested or stored; PII guard rejects identifiers; self-hosted; anonymised analytics |
| Over-trust | Disclaimer every answer; escalation; no binding-ruling language |
| IP | Permissive OSS only (MIT/Apache-2.0), notices kept, model/data licences recorded separately; official texts attributed, not owned |
| Scope creep (customs/personal cases) | Router declines + redirects; internal mode for staff judgement |
