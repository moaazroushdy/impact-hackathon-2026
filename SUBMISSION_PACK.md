# SUBMISSION_PACK — Impact Hackathon 2026 (deadline 17 Dec 2026)

Primary submission: **TAX-02 ميزان MIZAN** (see [RECOMMENDATION.md](RECOMMENDATION.md) for the v2 re-ranking: 1 MIZAN · 2 Decision Compass · 3 RASD-360 · 4 QIMA).
Platform: https://impacthackathon.itida.gov.eg/ · Requirements summary: [REQUIREMENTS.md](REQUIREMENTS.md) · Public repo: https://github.com/moaazroushdy/impact-hackathon-2026

Phase-1 weights: Impact 30% · Innovation 20% · Technical fit 20% · Feasibility 15% · Team & sustainability 15%.

---

## 1. Complete checklist (tick in order)

### Eligibility & account
- [ ] Confirm entry type: professional team **3–5 Egyptians** with higher qualifications + named leader, **or** Egyptian startup registered in Egypt, founded after 2019.
- [ ] Confirm no team member works for MoF / MCIT / affiliates (verify current rule on platform).
- [ ] Create account at impacthackathon.itida.gov.eg; read exact form fields, character limits, IP/confidentiality terms, prize/contract terms.
- [ ] Ask/verify: may one team submit to **multiple tracks**? (Assumption until verified: submit MIZAN only; Decision Compass is the ready second.)
- [ ] Verify DEC-03 track page in a real browser (it was JS-blocked on direct fetch; only needed if submitting Compass).

### Team (the #1 blocker in every track's QC — placeholders must not be submitted)
- [ ] Fill the team table in §3 below with real names, then copy into the platform form **and** replace bracketed placeholders in the chosen track's submission file.
- [ ] Leader contact email + phone verified (the account the organizers will actually reach).

### Content (MIZAN primary)
- [ ] Paste concept-note fields from `tracks/02-smart-tax-assistant/concept-note-ar.md` / `concept-note-en.md` (index in §4); trim to platform character limits without dropping the citation-or-silence contract or expiry engine.
- [ ] Attach presentation: `tracks/02-smart-tax-assistant/presentation.pdf` (ready, 13 pages) and/or link `presentation.html` + repo.
- [ ] Re-verify every law summary against the Official Gazette / ETA PDFs in `tracks/02-smart-tax-assistant/data/raw/` (tier-3 chunks are labelled «تحقق من النص الرسمي» — do not present them as official text).
- [ ] Re-check OSS stars/licences quoted from `GITHUB_RESEARCH.md` (verified 2026-12-14; stars move daily).
- [ ] Run the prototype once from a clean checkout: `python3 tracks/02-smart-tax-assistant/prototype/assistant.py --demo` and the tests/eval; confirm output matches `evidence/`.
- [ ] Open `presentation.html` offline, rehearse aloud twice with speaker notes (**N**), check RTL/Arabic rendering on the presenting laptop.
- [ ] No placeholder text (`[ ]`, `FILL`, `TODO`) anywhere in submitted fields/files.

### Submit & after
- [ ] Submit **before 17 Dec 2026** (do not wait for the last day; keep screenshots/confirmation of submission).
- [ ] Note in pitch/form where relevant: dispute-application deadline **31 Dec 2026** is real and near (MIZAN urgency hook).
- [ ] Qualified ideas announced 9 Jan 2027 → Phase 2 (10 Jan–4 Feb 2027): MVP + max 5-min video + technical report. Demo scripts are already written per track (see §4).

---

## 2. Exactly what Moaaz must fill / do before 17 Dec 2026

1. **Team:** recruit/confirm 3–5 members and fill §3 (names, roles, proof). Nothing else can be submitted honestly until this exists — every track QC flags it as the blocker.
2. **Account + rules:** register on the platform; confirm form fields/limits, multi-track rule, IP terms, eligibility documents.
3. **Choose:** confirm MIZAN primary (recommended) — or explicitly override using RECOMMENDATION.md evidence.
4. **Paste & attach:** MIZAN form answers (§4 index) + `presentation.pdf`; add repo link.
5. **Verify:** law summaries vs Gazette; OSS stars; prototype demo run; presentation rehearsal.
6. **Submit + screenshot confirmation.** Then prepare Phase-2 video (script ready: `tracks/02-smart-tax-assistant/DEMO_SCRIPT_5MIN.md`).

Optional but valuable: capture QIMA presentation/report screenshots on laptop (its QC is PARTIAL there); record the 5-min demo video early if the form accepts a link.

---

## 3. Team roles template (3–5 members — fill, do not submit placeholders)

| # | Name | Role | Proof / relevant experience | Email | Phone |
|---|---|---|---|---|---|
| 1 | [ ] | **Team leader** + product | [ ] | [ ] | [ ] |
| 2 | [ ] | AI / RAG lead (retrieval, guardrails, eval) | [ ] | [ ] | [ ] |
| 3 | [ ] | Arabic NLP (dialect, CAMeL Tools, OCR) | [ ] | [ ] | [ ] |
| 4 | [ ] | Tax/finance domain reviewer (ETA law verification) | [ ] | [ ] | [ ] |
| 5 | [ ] | Frontend/UX + DevOps/security (self-hosting, audit log) | [ ] | [ ] | [ ] |

Minimum viable 3: leader/product · AI/RAG+NLP · tax-domain reviewer (frontend/DevOps folded into leader/AI). Per-track role variants: Compass = macro-fiscal, Arabic NLP, data eng, product; RASD-360 = NLP, data eng, frontend, media analyst; QIMA = data eng, ML/valuation, product, valuation-expert reviewer.

---

## 4. Form-field answers index (per track — copy-paste sources)

### ⭐ TAX-02 MIZAN — `tracks/02-smart-tax-assistant/`
| Form field | Source file |
|---|---|
| Project name / one-liner / innovation / technical / impact / feasibility | `SUBMISSION_READY.md` (exact copy-paste answers) |
| Problem / solution (AR) | `concept-note-ar.md` |
| Problem / solution (EN) | `concept-note-en.md` |
| Executive summary | `EXECUTIVE_SUMMARY.md` |
| KPIs & evaluation | `KPI_AND_EVALUATION.md` |
| Data evidence | `data/DATA_CARD.md` (6 hashed official PDFs, 35 chunks) |
| OSS stack evidence | `GITHUB_RESEARCH.md` |
| Presentation | `presentation.html` · `presentation.pdf` (attach) |
| Prototype + proof | `prototype/assistant.py` · `evidence/` (eval 42/42, tests 8/8, screenshots) |
| 5-min demo script | `DEMO_SCRIPT_5MIN.md` |
| Honest gaps | `QC.md` (OCR pending, missing official PDFs, author-written eval) |

### DEC-03 Decision Compass — `tracks/03-decision-compass/`
Exec summary AR/EN + KPI-vs-weights + budget logic + risks + 5-min script + team table: `submission/SUBMISSION.md` · Concept: `concept-note.md` · Data: `data/DATA_CARD.md` (25,136 WDI obs; backtest MAE published) · OSS: `GITHUB_RESEARCH.md` (28 repos) · Presentation: `presentation.html` · Prototype: `prototype/compass.py` (9/9 tests) · QC: `QC.md`.

### MED-04 RASD-360 — `tracks/04-media-360/`
Exec summary + KPI + budget + risks + 5-min script: `SUBMISSION.md` · Concept: `concept-note.md` · Data: `DATA_CARD.md` (234 headlines, 46% gold accuracy) · OSS: `GITHUB_RESEARCH.md` · Presentation: `presentation.html` · Prototype: `prototype/demo.py`, `prototype/dashboard.html` · QC: `QC.md`.

### RE-01 QIMA — `tracks/01-real-estate-valuation/`
KPI plan + Phase-2 plan + budget + risks + 5-min script: `SUBMISSION.md` · Concept AR/EN: `concept-note-ar.md`, `concept-note-en.md` · Exec summary: `EXECUTIVE_SUMMARY.md` · Data: `data/DATA_CARD.md` (850 usable listings, MedAPE 23.8%) · OSS: `GITHUB_RESEARCH.md` · Presentation: `presentation.html` · Prototype: `prototype/qima_real.py` · QC: `QC.md`.

---

## 5. Primary MIZAN submission-ready folder/file index

`tracks/02-smart-tax-assistant/`
- `SUBMISSION_READY.md` — exact form answers + checklist (start here)
- `concept-note-ar.md` · `concept-note-en.md` · `concept-note.md` — paste-ready problem/solution
- `EXECUTIVE_SUMMARY.md` · `KPI_AND_EVALUATION.md` · `DEMO_SCRIPT_5MIN.md`
- `presentation.html` (interactive keynote, notes on **N**) · **`presentation.pdf`** (13 pages, 620 KB — attach this)
- `prototype/assistant.py` · `prototype/eval.py` · `prototype/eval_set.jsonl` · `prototype/test_assistant.py` · `prototype/README.md`
- `data/DATA_CARD.md` · `data/corpus.jsonl` (35 chunks) · `data/deadlines.json` (5) · `data/raw/` (6 official ETA PDFs) · `data/text/` (extractions)
- `evidence/` — demo/eval/test outputs, presentation desktop+mobile screenshots
- `GITHUB_RESEARCH.md` · `research.md` · `solution.md` · `QC.md`

---

## 6. PDF export instructions (presentations)

All four `presentation.html` files are single self-contained interactive decks (one scene visible at a time), so a naive print captures **only slide 1**. Correct method — add a print stylesheet that shows every scene, one per page, then headless-print:

```bash
# 1) make a print copy (original untouched)
python3 - <<'PY'
html = open('presentation.html').read()
css = '<style>@media print{header,footer,#notes,#modal,#overview,.fx{display:none!important}' \
      '.scene{display:block!important;page-break-after:always;animation:none}' \
      'main{padding-top:20px}body{background:#fff}}</style>'
open('/tmp/print.html','w').write(html.replace('</head>', css + '</head>'))
PY
# 2) print to PDF (any Chromium/Chrome; adjust binary path)
chromium --headless --no-sandbox --disable-gpu \
  --print-to-pdf=presentation.pdf --no-pdf-header-footer file:///tmp/print.html
```

Notes: scene class names may differ per track (`.scene` in MIZAN) — check the deck's CSS for the slide class and the `display:none` rule, and adapt the selector. Manual alternative: open the HTML in Chrome → Ctrl/Cmd+P → "Save as PDF" **after** applying the same print CSS via DevTools, otherwise you get one page.

**Status 2026-12-14:** MIZAN PDF generated this way with headless Chromium — `tracks/02-smart-tax-assistant/presentation.pdf`, **13 pages** (12 scenes + overflow), 620,016 bytes, text verified via `pdftotext`. Other tracks: generate on demand with the recipe above (not pre-generated; MIZAN is the primary).
