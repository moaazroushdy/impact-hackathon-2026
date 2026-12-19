# RASD-360 prototype v2 (real data)
Run: `python3 rasd360.py` → results_v2.json + dashboard.html (234 real RSS headlines).
Tests: `python3 -c "import sys;sys.path.insert(0,'tests');sys.path.insert(0,'.');import test_rasd360 as t;[getattr(t,n)() for n in dir(t) if n.startswith('test_')];print('ALL PASS')"` (5 tests, stdlib only; pytest optional).
Legacy synthetic demo.py kept labelled illustrative; v2 is the real-data path.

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
