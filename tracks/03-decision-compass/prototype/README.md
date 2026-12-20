# Prototype — بوصلة القرار | Decision Compass (v2, real data)

Stdlib-only Python. Proves three loops on **stored real public data**
(`../data/`, see `../data/DATA_CARD.md`): indicator explorer → transparent
scenario what-if → forecast accountability (expanding-window backtest,
zero lookahead, unit-tested).

## Run
```bash
cd prototype
python3 compass.py --list                 # 45 real series catalogue
python3 compass.py --indicator FP.CPI.TOTL.ZG
python3 compass.py --backtest FP.CPI.TOTL.ZG   # MAE/RMSE/bias, data<t only
python3 compass.py --demo                 # out/demo.html + forecast_accountability.csv
python3 compass.py --oil 20 --rates-bp 200 --egp-dep 15   # AR/EN brief (out/)
python3 -m unittest -v                    # 9 tests
```
Open `out/demo.html` in any browser (self-contained, no network).
Screenshots: `screenshots/` (demo + presentation, desktop + mobile).

## Honesty labels (by design)
- Charts: real WDI/IMF/EIA rows only; IMF 2026+ labelled projections.
- Scenario coefficients: **illustrative assumptions**, printed in every
  output; production = MoF-calibrated with intervals.
- Backtest: forecast(t) uses data < t only; errors published (inflation
  AR(1) MAE 6.12pp 2008–2025). Descriptive OLS ≠ causal elasticity;
  insignificant oil→growth relation is reported as insignificant.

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
