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
