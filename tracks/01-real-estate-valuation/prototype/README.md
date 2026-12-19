# QIMA prototype v2 — REAL DATA (قيمة)
**Runs on 1,000 real Egypt listings (CC-BY-4.0), 850 usable after documented
cleaning — see ../data/DATA_CARD.md.** Asking prices, not transactions; output is
indicative with interval + confidence grade. Old `qima.py` is SYNTHETIC-only
mechanics reference, clearly labelled; `qima_real.py` is the demo that counts.

## Run (Python 3, stdlib only — no pip)
```bash
python3 qima_real.py                       # 150 m2 Apartment, New Cairo
python3 qima_real.py --city "New Capital" --type Commercial --area 90 --bed 0
python3 qima_real.py --city Mansoura       # thin data -> widening + grade D
python3 qima_real.py --selftest --html     # real holdout + Arabic report_real.html
python3 qima_real.py --json                # machine-readable audit pack
python3 test_qima_real.py                  # smoke tests (must print ALL TESTS PASS)
```
## Measured result (2026-12-14, run-output-real.txt)
New Cairo 150m²: **6,815,550 EGP (45,437 EGP/m² cash-equiv)**, 80% interval
4.18–11.10M, grade A, 8 real comps (Hyde Park list 89,045/10y → cash 43,575).
Real holdout (n=170): **MedAPE 23.8%, within ±15% 32.4%**; apartments-only
MedAPE 20.5%. Honest ridge baseline — Phase-2 target ≤10% (LightGBM+geo+more data).
Price map: New Cairo median 83,333 list → 54,839 cash-equiv EGP/m².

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
