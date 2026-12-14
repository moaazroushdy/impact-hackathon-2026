# DATA_CARD — رصد ٣٦٠ (fetched 2026-12-14)
| Dataset | Source | Size | License/terms | Use |
|---|---|---|---|---|
| RSS headlines | Sky News Arabia rss.xml (79), RT Arabic (100), Al Jazeera English (25), Egypt Independent (10), Mada Masr (10), Daily News Egypt (10) | **234 headlines** title+link+date+desc≤500ch | Public RSS offered for syndication/reading; headlines+links only, no full-text redistribution; respect publisher terms/robots | Real demo corpus `data/rss_headlines.json` |
| BBC Arabic RSS | feeds.bbci.co.uk/arabic/rss.xml | 0 this run (403 proxy); previous demo fetched 10 | Public RSS | Recorded as blocked, not invented |
| Egyptian outlets Youm7/Al-Masry/Masrawy/Shorouk | — | 0 (egress approval pending) | Public sites | Gap declared; Egyptian coverage via Egypt Independent/Mada/DNE (EN) + MoF (AR) |
| ArSarcasm-v2 test | github.com/iabufarha/ArSarcasm-v2 | 3,000 test; **306 egypt** (NEG188/NEU100/POS18, sarcasm 155) | **MIT** | Gold eval; 200 Egypt sample stored `data/arsarcasm_egypt_sample.json` |
| ASTD | github.com/mahmoudnabil/ASTD | 10,006 tweets OBJ6691/NEG1684/NEUTRAL832/POS799 | **GPL-2.0** | Aggregate counts only, text NOT redistributed `data/astd_aggregate.json` |
| MoF official snippets | mof.gov.eg public homepage | 50 Arabic snippets | Official public page; verify on site | Claim-matching corpus `data/mof_official_sample.json` |
## Computed (not invented)
Sentiment lexicon on 234: negative 68, positive 17, neutral 149. Topics mostly `other` (216) — general feeds are not MoF-filtered; production adds relevance filter. Lexicon accuracy on 200 Egypt gold = **46.0%** (sarcasm-heavy) — honest baseline proving need for CAMeLBERT-DA fine-tune. Claim flags: 6 numeric % claims, 0 matching official % in snippets → human review queue.
## Ethics
Public data only, no login scraping, no individual profiling, aggregate reporting, human decides on rumors.
