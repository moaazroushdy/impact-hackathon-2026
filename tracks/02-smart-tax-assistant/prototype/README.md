# Mizan | ميزان — Prototype (TAX-02)

Python **stdlib only** demo of the citation-or-silence contract: TF-IDF retrieval over a small
knowledge base of facilitation-rule **summaries** (clearly sourced/labelled — not official law
text; verify against eta.gov.eg / Official Gazette before any real use).

## Run
```bash
cd prototype
python3 assistant.py --demo
python3 assistant.py "أنا مشروع صغير، إيه النظام المبسط؟"
python3 assistant.py "What is the cap on late payment charges?"
python3 assistant.py --eligibility 4000000
python3 assistant.py --eligibility 25000000 --no-e-invoice
python3 assistant.py            # interactive (exit to quit)
```

## What it proves
- Answers with citation + effective date + status/expiry + disclaimer, 3 follow-ups.
- Expiry warning (Law 5/2025 windows EXPIRED) and deadline warning (Law 152/2026 → 31 Dec 2026).
- Eligibility decision tree for Law 6/2025 simplified system (≤ EGP 20M) + illustrative estimate bands.
- Decline + clarify + escalate-with-summary for uncovered questions (no guessing).
- Privacy guard: rejects national-ID / tax-reg-like numbers; no personal data needed (Law 151/2020).
- Egyptian-dialect Arabic input; English input answered in English.

Production design (Haystack + Qdrant + BGE-M3 + CAMeL) is in `../solution.md` / `../research.md`.
