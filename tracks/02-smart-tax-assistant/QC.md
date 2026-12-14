# QC — MIZAN v2 (2026-12-14) · Skills: find-skills (local legendary-presentations + interactive-presentation adopted, no external search needed) 
## Legendary gates (15)
| # | Gate | Verdict | Evidence |
|---|---|---|---|
|1|Outcome+throughline|PASS|EXECUTIVE_SUMMARY ask/promise; throughline citation-or-silence|
|2|Hook/stakes/promise ≤3 scenes|PASS|Scenes 1-3: prediction vote → 17-day countdown → 3 questions|
|3|Sparkline + 1 S.T.A.R. + New Bliss|PASS|But/Therefore scenes; STAR = live eligibility demo scene 6; closing callback|
|4|Headline=takeaway, headline-only story|PASS|Overview (G) lists 12 takeaway headlines in order|
|5|SUCCESs|PASS|Concrete dates/EGP, credible tiers, one citizen story|
|6|One idea/scene, ma, back-of-room|PASS|h1 clamp 30-54px; screenshots viewed|
|7|One metaphor mapped + limits|PASS|Scale/ميزان scene 4 incl. where it breaks|
|8|Complex in layers, misconception-first|PASS|Scene 4 misconception → scene 5 journey → modals|
|9|Honesty: sourced/labelled, limits first|PASS|Tier labels; eval limits stated scene 8; budget labelled estimates|
|10|Specific ask|PASS|Phase-2 selection, dates, deliverables, risk removed|
|11|Timing sums + spare|PASS|Script 0:00-9:00 for pitch; 5-min demo script separate|
|12|Notes opening/closing + backup|PASS|N notes every scene; chaos scene = hard-question backup|
|13|Callback closes loop|PASS|Final scene returns to Law 5 question|
|14|Attention: open loop, re-hooks|PASS|Vote loop scene 1; chaos/demo re-hooks|
|15|Concept order §8|PASS|Belief→contradiction→predict→example→mechanism→name→breaks|
## Interactive-presentation gates
| Check | Verdict | Evidence |
|---|---|---|
|Single self-contained HTML, zero deps|PASS|presentation.html 21KB, no external refs|
|Dual theme --k (D)|PASS|color-mix interpolation, toggle in header|
|Token on SVG + click-inspect modals|PASS|Scene 5 animated token, 5 nodes → modal|
|Presenter: Space/arrows/N/G/L/A/C/P/F|PASS|Implemented; notes AR with timing|
|Chaos what-if + persona lens|PASS|Scene 10 (4 faults); exec/arch/auditor pills|
|Live demo widgets|PASS|Eligibility slider (deterministic bands), 3 canned asks incl. decline+PII|
|JS syntax|PASS|node --check OK|
|Console errors|PASS|Headless dump-dom: 1 active scene, no Uncaught/Syntax/Reference errors|
|Desktop 1440x900 screenshot viewed|PASS|evidence/presentation-desktop.png|
|Mobile 390x844 screenshot viewed|PASS|evidence/presentation-mobile.png (header overlap found & fixed, re-shot)|
|RTL Arabic ligatures|PASS|Word-level only, no letter splitting; dir=rtl, numbers LTR|
|Reduced motion|PASS|prefers-reduced-motion media query|
## Prototype / data gates
| Check | Verdict | Evidence |
|---|---|---|
|Eval 42 cases|PASS 42/42|evidence/eval-output.txt (author-written — held-out set = Phase 2, stated)|
|Unit tests|PASS 8/8|evidence/test-output.txt|
|Demo output|PASS|evidence/demo-output.txt (EXPIRED, 17-day countdown, decline, PII)|
|Official PDFs hashed|PASS|data/DATA_CARD.md SHA-256 table, 6 files 2.87MB|
|Expired provisions flagged|PASS|Law 5 EXPIRED chunk + deadline registry|
|GitHub stars/licences verified|PASS|GITHUB_RESEARCH.md via API 2026-12-14|
## Known fails / open (honest)
- Decision 450/2026 + correction PDF are scanned: no text layer → Arabic OCR pending (tier-3 only).
- No official PDFs yet for Laws 5,148-150,153-155/2026 or Decision 420/2025.
- Team names/contact not filled (SUBMISSION_READY.md checklist) — user must complete before 17 Dec.
- Eval overfit risk: questions authored with corpus; independent expert labelling required Phase 2.
