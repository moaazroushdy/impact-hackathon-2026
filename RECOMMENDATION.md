# Which ONE track should Moaaz actually submit? (ranked, v2 evidence 2026-12-14)

Submitting four dilutes team story (15% of Phase-1 score) and Phase-2 build effort. Deliver all four here; submit one (two max if platform allows — verify on platform). Ranking below was re-done after the v2 real-data upgrade; the primary did not change, #2/#3 swapped on evidence.

## 1) TAX-02 — ميزان MIZAN ⭐ submit this (unchanged — evidence strengthened it)
- Direct reuse of proven assets: CRM AI Assistant (RAG + validation + human handoff), WE E-Receipt tax-domain familiarity, Kafka event thinking for knowledge updates.
- **v2 evidence:** 6 official ETA PDFs downloaded + SHA-256 hashed, 35-chunk tiered corpus (14 official / 5 announcement / 16 labelled summary), 5-deadline registry, eval 42/42 + tests 8/8, presentation screenshots verified desktop+mobile. Data is official and public — no scraping legality fight, no platform API dependency.
- Demo is deterministic and judge-proof: citation-or-silence, expired-law warning (Law 5/2025 EXPIRED 12 Aug 2025), eligibility checker, PII decline. Feasibility 15% + technical fit 20% score high; impact measurable (call-centre deflection, facilitation uptake before deadlines — note the real dispute-application deadline 31 Dec 2026).
- Honest weaknesses (stated in QC): eval questions author-written (held-out expert set = Phase 2); Decision 450/2026 scanned → Arabic OCR pending; official PDFs still missing for Laws 5, 148–150, 153–155/2026 (tier-2/3 only there).
- Risk: many teams will submit chatbots — differentiation is the guardrail contract, keep it front and centre.

## 2) DEC-03 — بوصلة القرار Decision Compass ⬆ (was #3; strongest v2 data evidence)
- **v2 evidence:** 25,136 real WDI observations / 1,368 indicators, IMF WEO 282 rows, peers 414, EIA Brent 26; 28 OSS repos API-verified; 9/9 tests incl. zero-lookahead proof. It *proved* its own problem: WDI has zero Egypt cash-deficit values and central-gov debt only in 2007, while IMF debt is 86.8% of GDP (2025).
- **Backtest MAE published, not hidden:** inflation AR(1) MAE 6.12pp (bias −1.49pp), growth 1.16pp, expanding-window 2008–2025 — forecast accountability demonstrated on ourselves first. That honesty is the differentiator judges can verify in the repo.
- Fits MaFin quant/scenario skills. Risk remains: broadest scope, senior policymaker audience, hardest impact proof in 4 weeks; scenario coefficients still labelled illustrative; MoF/CBE/CAPMAS primary PDFs not yet ingested (Phase-2 core task); FRED series timed out.
- Verdict: best *second* submission if multi-track is allowed.

## 3) MED-04 — رصد ٣٦٠ RASD-360 ⬇ (was #2; v2 measurement exposed the accuracy gap)
- Fits stickman/media instincts + doctor-leads data-engine + Egyptian-dialect edge; live demo on 234 real headlines + 50 MoF snippets, 14-slide presentation screenshot-verified.
- **v2 evidence cuts both ways:** lexicon baseline is only **46% accuracy on 200 Egyptian gold items** (ArSarcasm-v2, sarcasm-heavy) — honestly published, and it makes the CAMeLBERT-DA fine-tune case, but MED-04 is judged on real examples and prior ministry tools disappointed exactly on accuracy. Egyptian outlets (Youm7/Al-Masry/Masrawy/Shorouk) and BBC Arabic RSS were blocked/unavailable — coverage gap declared.
- Risk: social platform API access/ToS in Phase 2; must prove dialect F1 on a gold set before judges trust it. Winnable, but the proof burden is now quantified and large.

## 4) RE-01 — قيمة QIMA (unchanged)
- Strong design (installment present-value normalisation, audit pack, grade A→D widening) and now real data: 1,000 listings → 850 usable, 97 compound benchmarks, 17 market anchors, tests pass.
- **Honest MedAPE 23.8% on a real holdout (20.5% apartments)** vs ≤10% Phase-2 target — credible and well-explained (asking ≠ sale, compound/new-city skew, no rent/age/floor), but RE-01 accuracy is literally tested on known-value properties, so the gap is the score. Listing-data legality (portal ToS/partnership) and no real-estate domain credibility on team yet. Highest build risk Jan–Feb. No presentation screenshots yet (capture on laptop).

## Before 17 Dec 2026
See [SUBMISSION_PACK.md](SUBMISSION_PACK.md) for the complete checklist. In short:
1. Form team 3–5 (leader + AI/data + finance/tax domain + product/frontend) or confirm startup eligibility (registered Egypt, after 2019).
2. Create account at impacthackathon.itida.gov.eg, verify form fields/limits + multi-track rule + IP terms.
3. Paste MIZAN concept-note, attach presentation (PDF ready: `tracks/02-smart-tax-assistant/presentation.pdf`), fill team names/roles everywhere bracketed.
4. Re-verify law summaries vs Official Gazette/ETA PDFs; re-check OSS stars/licences quoted.

<!-- bounded-hill-climbing:v1 -->
## Bounded Hill Climbing — every stage + final whole

Core: [skills/bounded-hill-climbing/SKILL.md](skills/bounded-hill-climbing/SKILL.md). This repo uses bounded
candidate tournaments at every meaningful stage and again on the final whole:
diverse candidates → frozen objective + hard gates → cheap screening → diverse
beam/Pareto → one-lever refinement → keep only measured improvement above noise →
ledger → final-whole climb. Micro budget = 3 candidates/beam 2/1+1 rounds.
Standard = 5–8 screened to beam 3, max 2 refinement rounds/stage + max 3 final
rounds. Deep only by explicit owner order. Stop on target, 2 no-keep rounds,
marginal gain/noise, evaluator disagreement, or cap — never very long loops.

- **Domain:** prediction
- **Stage map:** problem/data sources → features/model → calibration/interval → explanation/UI → unseen holdout validation → final submission whole
- **Every existing skill** carries a skill-specific Bounded Hill-Climb Contract.
- **Ledger:** `docs/hill-climb-ledger.md`.

<!-- incomplete-list-open-loop:v1 -->
## Incomplete-List Open Loop (owner order 2026-12-19)
Where a list/table/checklist genuinely fits, consider the empty-table
retention pattern (`skills/incomplete-list-open-loop/SKILL.md`): Frame 0
shows a titled incomplete table/list/scale with named rows, muted-readable
(topic + stakes + open question in 2s, presentation-opening and
process-first compatible); rows fill one by one on beats, strongest/verdict
row last, completed table held at the end. Adaptation here: evidence/feature board fills toward the estimate; uncertainty shown.
Declare row count + fill times in the brief/plan; every promised row paid
off, no fake/padded rows, safe-zone/168px readability, SFX or deliberate
silence per row fill. Bounded hill-climb tournament on list title, row
order, fill timing; measure stayed/VVSA, APV/completion, rewatch, share/save
vs comparable work, one variable per test. Evidence: Logan Forsyth breakdown
(8.3M -> 43.9M creator-reported repost example, not controlled proof).

<!-- hook-taxonomy-mandatory:v1 -->
## Hooks Mandatory (owner order 2026-12-20)
Every video/output here MUST pass the hook gate
(`skills/hook-taxonomy-mandatory/SKILL.md`, 36 hook types:
anticipation, fake-out, danger, curiosity gap, incomplete list,
process-first, before/after, impossible number, villain, confession,
wrong-answer, countdown, comparison, shock, question, pattern
interrupt, audio/text hooks, and more). No script/render without
declared hook: types, source scene, Frame 0, 0-4 word text, first
line, first sound, open question, stakes, partial/full payoff times.
STORY LAW: open at the MOST EXCITING scene (cold open / in medias
res), withhold its outcome, then rewind/continue and return to that
scene for payoff; never setup/greeting/logo/title/definition first.
Muted 2s: topic+stakes+question. Hill-climb 5-8 hook TYPES -> beam 3
-> blind pairwise; partial payoff ~25%, re-hook 40-60%, full payoff +
callback. Adaptation here: impossible-number/question opening toward the estimate, uncertainty shown. Truth/Arabic veto;
measure VVSA/stayed + APV/completion, predicted vs realised logged.
Evidence: Sam Foundation reel anticipation/fake-out/danger (creator
claim, lead-magnet engagement, not proof); no hook guarantees virality.
