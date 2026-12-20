# Impact Hackathon 2026 — Four Winning Solutions (Public)

ITIDA / Ministry of Finance / MCIT — AI for public finance. Deadline Phase 1: **17 Dec 2026**.
Public repo: https://github.com/moaazroushdy/impact-hackathon-2026

Official requirements: [REQUIREMENTS.md](REQUIREMENTS.md) · Ranked recommendation: [RECOMMENDATION.md](RECOMMENDATION.md) · **Start here to submit: [SUBMISSION_PACK.md](SUBMISSION_PACK.md)**

> **v2 (2026-12-14) — real-data upgrade.** Every track was rebuilt on real, sourced data with a data card, GitHub OSS research verified via the GitHub API, honest measured baselines (including weak ones), and a QC report. Synthetic/demo data is labelled as such everywhere it remains; nothing synthetic is presented as a market/official fact.

## The four tracks

| Track | Solution | Presentation | Prototype | Data card | QC | Submission |
|---|---|---|---|---|---|---|
| RE-01 Real Estate Valuation | **قيمة QIMA** — every number ships with its evidence | [presentation.html](tracks/01-real-estate-valuation/presentation.html) | [qima_real.py](tracks/01-real-estate-valuation/prototype/qima_real.py) | [DATA_CARD](tracks/01-real-estate-valuation/data/DATA_CARD.md) | [QC](tracks/01-real-estate-valuation/QC.md) | [SUBMISSION](tracks/01-real-estate-valuation/SUBMISSION.md) |
| TAX-02 Smart Tax Assistant ⭐ primary | **ميزان MIZAN** — citation or silence | [presentation.html](tracks/02-smart-tax-assistant/presentation.html) · [PDF](tracks/02-smart-tax-assistant/presentation.pdf) | [assistant.py](tracks/02-smart-tax-assistant/prototype/assistant.py) | [DATA_CARD](tracks/02-smart-tax-assistant/data/DATA_CARD.md) | [QC](tracks/02-smart-tax-assistant/QC.md) | [SUBMISSION_READY](tracks/02-smart-tax-assistant/SUBMISSION_READY.md) |
| DEC-03 Decision Compass | **بوصلة القرار** — assistant with receipts | [presentation.html](tracks/03-decision-compass/presentation.html) | [compass.py](tracks/03-decision-compass/prototype/compass.py) | [DATA_CARD](tracks/03-decision-compass/data/DATA_CARD.md) | [QC](tracks/03-decision-compass/QC.md) | [SUBMISSION](tracks/03-decision-compass/submission/SUBMISSION.md) |
| MED-04 Media 360 | **رصد ٣٦٠ RASD-360** — hears the street in Egyptian dialect | [presentation.html](tracks/04-media-360/presentation.html) | [demo.py](tracks/04-media-360/prototype/demo.py) | [DATA_CARD](tracks/04-media-360/DATA_CARD.md) | [QC](tracks/04-media-360/QC.md) | [SUBMISSION](tracks/04-media-360/SUBMISSION.md) |

## v2 real-data highlights (measured 2026-12-14, honest baselines)

- **قيمة QIMA (RE-01):** 1,000 real Egypt listings (Hugging Face `elsiddik/egypt-real-estate-prices-compounds-2026`, CC-BY-4.0; PropertyFinder/Nawy/Dubizzle/Aqarmap asking prices, scraped 2026-09-15→11-05) → **850 usable** after documented cleaning; 97 compound benchmarks; 17 dated market anchors (Tarteel, Touch It, NUCA, CAPMAS). Installment prices PV-normalised to cash-equivalent (e.g. New Cairo median 83,333 → 54,839 EGP/m²). **Honest holdout MedAPE 23.8% all-type / 20.5% apartments** (target ≤10% Phase 2) — asking ≠ sale is stated as limitation #1. Tests pass; old synthetic `qima.py` kept only as labelled mechanics reference.
- **ميزان MIZAN (TAX-02) ⭐:** **6 official ETA PDFs** (2.87 MB, SHA-256 hashed in data card: Laws 6, 7/2025; 151, 152/2026; MoF Decision 450/2026; 149/150/151 correction) → **35-chunk corpus** (14 tier-1 official text, 5 tier-2 ETA announcements, 16 tier-3 labelled summaries) + 5-deadline registry. Verified corrections vs v1 (Law 6/2025 effective 1 Mar 2025; Law 5/2025 EXPIRED 12 Aug 2025). **Eval 42/42, unit tests 8/8** (eval author-written — held-out expert set is Phase 2, stated). Desktop+mobile presentation screenshots in `evidence/`. Gaps declared: Decision 450/2026 + correction are scanned (Arabic OCR pending); no official PDFs yet for Laws 5, 148–150, 153–155/2026.
- **بوصلة القرار Decision Compass (DEC-03):** **25,136 real World Bank WDI observations / 1,368 Egypt indicators (2000–2025)**, 800 selected macro-fiscal rows, 414 peer rows (MAR/JOR/TUN/EGY), **282 IMF WEO** rows (Oct-2026 vintage, projections labelled), 26 EIA Brent rows; **28 OSS repos verified** via GitHub API. Proved the fiscal-data gap (WDI: zero Egypt cash-deficit values, central-gov debt only 2007; IMF gov debt 86.8% of GDP 2025). **Published backtest (zero-lookahead, unit-tested): inflation AR(1) MAE 6.12pp, bias −1.49pp; growth MAE 1.16pp** — published, not hidden. 9/9 tests; 144-row forecast-accountability log.
- **رصد ٣٦٠ RASD-360 (MED-04):** **234 real RSS headlines** (Sky News Arabia, RT Arabic, Al Jazeera EN, Egypt Independent, Mada Masr, Daily News Egypt) + **50 official MoF snippets** + ArSarcasm-v2 Egyptian gold (306 egypt tweets; 200 stored sample, MIT) + ASTD aggregate counts only (10,006 tweets, GPL-2.0, text not redistributed). **Honest lexicon baseline: 46.0% accuracy on 200 Egyptian gold items** (sarcasm-heavy) — the measured case for CAMeLBERT-DA fine-tuning. BBC Arabic RSS blocked (403) and Egyptian-outlet gap declared, not filled with invented data.

## What's in each track folder

`research.md` + `GITHUB_RESEARCH.md` (real OSS projects, stars/licences verified 2026-12-14) · `solution.md` (full design, MVP, KPIs, demo script) · `concept-note*.md` (Arabic + English, paste-ready) · `data/` + DATA_CARD (sources, licences, dates, gaps) · `prototype/` (runnable, stdlib-only Python, tested) · `presentation.html` (single self-contained interactive keynote, zero external deps, Egyptian-Arabic speaker notes on **N**, overview **G**, dual theme **D**) · `QC.md` (legendary-presentations 15 gates + interactive + prototype/data gates, fails stated).

Skills used: find-skills gate → legendary-presentations (story) → interactive-presentation (render). Built 2026-12-14. Law summaries must be re-verified against the Official Gazette before submission; OSS stars move daily — re-check before quoting.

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

## First-Time-Right Art (owner order 2026-12-19)
Mandatory before any art/visual production in this repo: read and apply
`docs/FIRST_TIME_RIGHT_ART.md` — style bible + proof frame, 5–8 art-direction
candidates screened to beam 3, blind pairwise finalists, beauty rubric
avg>=8/no axis<7, Docker-terminal golden anchor, no full render/build before
proof frame passes, predicted-vs-owner-verdict ledger. Openings: 5–8 candidates,
muted first-2s topic+stakes+open question. Every transition declares intentional
SFX or deliberate silence with reason in the SFX ledger; QC fails missing declarations.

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

## Abdo Builds Things skills in this pipeline (owner order 2026-12-19)

Extracted by studying the Abdo Builds Things channel; canonical source: https://github.com/moaazroushdy/abdo-builds-things-skills (money figures there are the creator's claims pre-expenses, never profit promises). Invoke each skill at its pipeline stage, not as parked files:

- `skills/abdo-builds-things/build-for-one-real-person/SKILL.md` — discovery/MVP scope: one real person, scattered-data pain, silent test before scaling.
- `skills/abdo-builds-things/guides-lead-magnet/SKILL.md` — publish/distribution stage: every video/experiment becomes a tools page + calculator that captures leads.
- `skills/abdo-builds-things/agent-qc-before-delivery/SKILL.md` — pre-delivery gate: contact sheet, reference comparison, invented-items file before owner sees output.
- `skills/abdo-builds-things/agent-ops-claude-md/SKILL.md` — session start / repo operating rules: standing laws, subagents by difficulty.
- `skills/abdo-builds-things/model-benchmark-known-answer/SKILL.md` — model/tool selection before generation spend: known-answer tests + credit measurement.

Hard gates stay: approved start/proof frame before render, agent QC before delivery, break-even math before production spend, no invented numbers.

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
