# MIZAN prototype — run it in 30 seconds (stdlib only, no installs)
```bash
cd tracks/02-smart-tax-assistant
python3 prototype/assistant.py --demo --today 2026-12-14
python3 prototype/assistant.py "مشروعي 4 مليون، هدفع كام؟"
python3 prototype/assistant.py "What is the cap on late payment charges?"
python3 prototype/assistant.py --eligibility 4000000
python3 prototype/assistant.py --eligibility 25000000 --no-e-invoice
python3 prototype/assistant.py --deadlines --today 2026-12-14
python3 prototype/eval.py            # 42 cases
python3 -m unittest prototype.test_assistant -v   # 8 tests
python3 prototype/assistant.py        # interactive
```
**What it proves:** citation-or-silence over the real corpus in `../data/corpus.jsonl` (35 chunks,
tiered sources); EXPIRED warning (Law 5, 12 Aug 2025); 17-day countdown to 31 Dec 2026 dispute
deadline; deterministic Law 6/2025 eligibility + illustrative estimate; decline+escalate for
customs/out-of-scope; PII rejection; Egyptian dialect + English.
**Honest limits:** TF-IDF, not BGE-M3; eval questions author-written (held-out expert set = Phase 2);
tier-3 chunks labelled «verify official text». Production design: `../solution.md`, `../GITHUB_RESEARCH.md`.
Evidence: `../evidence/demo-output.txt`, `eval-output.txt`, `test-output.txt`.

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
