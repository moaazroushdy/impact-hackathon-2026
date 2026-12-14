# SUBMISSION — رصد ٣٦٠ · ITIDA Impact Hackathon 2026 (deadline 17 Dec 2026, team 3–5)
## Exec summary
Egyptian-dialect-first media radar for MoF: lawful RSS/API ingestion, sentiment with evidence, claim-vs-official matching, spike early-warning, complaint routing, role dashboards AR/EN. Demo on **234 real headlines + 50 official MoF snippets + 306 Egyptian gold tweets**; honest lexicon baseline 46% → CAMeLBERT-DA production path.
## KPI vs weights
Impact 30: rumor detection time hours→minutes, morning brief, complaint routing. Innovation 20: dialect+sarcasm, evidence spans, claim diff vs versioned official corpus. Technical 20: permissive OSS stack, measured gold eval. Feasibility 15: RSS/API only, 8-week MVP. Team/sustainability 15: 4 roles (NLP, data eng, frontend, media analyst), OSS = no license lock-in.
## Budget/implementation (proposal, labelled)
Weeks1-2 ingestion+relevance filter; 3-4 CAMeLBERT-DA fine-tune on ASTD/ArSarcasm+MoF gold; 5-6 claim matching+spikes; 7 dashboards; 8 pilot+eval. Cloud GPU fine-tune + 2 VMs; main cost = annotation of 5k MoF-domain Egyptian items.
## Risks/IP/privacy
Public data only; no individual profiling; aggregate sentiment; human review for rumors; GPL ASTD not redistributed; MARBERT/AraBERT license risk avoided; publisher terms respected (headlines+links).
## 5-min demo script
0:00 cold-open rumor scene → 0:45 live 234 headlines dashboard → 1:45 evidence spans + negation → 2:45 claim flag vs MoF → 3:45 gold eval honesty 46%→model plan → 4:30 spike + ask.
