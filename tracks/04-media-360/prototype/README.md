# RASD-360 prototype (MED-04)
Python 3 stdlib only — no installs.
```bash
cd prototype
python3 demo.py            # synthetic labelled corpus → dashboard.html + results.json
python3 demo.py --live     # also tries a real lawful RSS fetch (BBC Arabic headlines), falls back gracefully
open dashboard.html        # search/filter by topic, sentiment, medium; evidence words per item
```
Shows: Egyptian-dialect lexicon sentiment **with evidence words** (incl. negation «مش وحش»), topic classification (taxes/customs/debt/minister/subsidies/wages/services), spike early-warning (z-score vs baseline), rumor flags vs official-statement list (claim % vs official %), complaints/suggestions mining, topic share.
⚠ Corpus items are **synthetic illustrative examples**, labelled as such in code, console and dashboard. Production replaces the lexicon with fine-tuned MARBERT/CAMeLBERT + evidence layer and ingests lawful RSS/official APIs (see ../research.md).
