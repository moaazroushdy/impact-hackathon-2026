# SUBMISSION PACK — DEC-03 بوصلة القرار | Decision Compass
ITIDA Impact Hackathon 2026 · Public Finance · Deadline 17 Dec 2026 · Team 3–5
Weights: Impact 30 · Innovation 20 · Technical 20 · Feasibility 15 · Team/Sustainability 15

## 1. Executive summary (EN)
Egypt's Ministry of Finance absorbs Arabic/English reports from the IMF, World
Bank, banks and think tanks, but institutional recall is manual: "what did we
forecast, who was right, what does +$10 oil do to our budget?" takes days.
**Decision Compass** is an assistant (not a replacement) with five loops:
ingestion of public AR/EN reports → claim extraction with page-level provenance
→ forecast-vs-actual accountability → transparent scenario engine (oil/rates/
FX/commodities, labelled assumptions + intervals) → AR/EN 1-page brief with
three alternatives. We already pulled **25,136 real WDI observations (1,368
indicators, 2000–2025), IMF WEO (282 obs), EIA Brent, peer data (414 obs)**
and proved the gap the product exists for: WDI has zero Egypt cash-deficit
values, central-gov debt only in 2007, fiscal series ending 2015 — while IMF
general-gov debt is 86.8% of GDP (2025). Our expanding-window backtest
(zero lookahead) shows simple inflation forecasts miss by 6.12pp MAE —
published openly, because accountability starts with ourselves. Prototype
runs today (stdlib Python, 9 tests, interactive demo on real data).

## 2. الملخص التنفيذي (AR)
تستقبل وزارة المالية تقارير عربية وإنجليزية من صندوق النقد والبنك الدولي
والبنوك ومراكز الفكر، لكن الاستدعاء المؤسسي يدوي: «ماذا توقعنا؟ ومن كان
مصيبًا؟ وما أثر ارتفاع النفط ١٠ دولارات على الموازنة؟» يستغرق أيامًا.
**بوصلة القرار** مساعد (لا بديل) بخمس حلقات: استيعاب التقارير العامة،
استخراج الادعاءات بمصدرها وصفحة الاقتباس، محاسبة التوقعات مقابل الفعلي،
محرك سيناريوهات شفاف بافتراضات مُعلنة وفترات عدم يقين، ومذكرة قرار من
صفحة واحدة بالعربية والإنجليزية بثلاثة بدائل. سحبنا فعليًا ٢٥٬١٣٦ مشاهدة
حقيقية من البنك الدولي وبيانات صندوق النقد وبرنت، وأثبتنا الفجوة: لا قيم
للعجز النقدي المصري في بيانات البنك الدولي، والدين الحكومي ٨٦٫٨٪ من
الناتج (٢٠٢٥، صندوق النقد). اختبارنا الرجعي بدون نظر للمستقبل يُظهر خطأ
توقع التضخم ٦٫١٢ نقطة — منشور بشفافية. القرار يبقى بشريًا.

## 3. KPI vs evaluation weights
| Weight | Claim | Evidence in this folder | KPI / target |
|---|---|---|---|
| Impact 30 | Briefs days → <1h; every number traceable | demo on real data; DATA_CARD | turnaround, % claims w/ provenance ≥98% |
| Innovation 20 | Forecast accountability + gap detection, not PDF chatbot | backtest + accountability log; fiscal-gap proof | % open forecasts scored ≥90% |
| Technical 20 | Verified OSS, contract-first schemas, zero-lookahead tests | GITHUB_RESEARCH (28 repos, live stars); 9 tests | extraction F1 on labelled AR set; interval coverage |
| Feasibility 15 | Public data only; prototype runs; 4 templates scoped | prototype/ + screenshots | MVP Phase 2: 10 Jan–4 Feb 2027 (per track) |
| Team/Sustain. 15 | [FILL names/roles: macro-fiscal, Arabic NLP, data eng, product] | pilot→support model below | pilot success criteria agreed upfront |

## 4. Implementation & budget logic (no invented figures)
Phase 1 concept (this pack) → Phase 2 MVP (MoF 24 months + IMF/WB corpus,
claim store, tracker, scenario v1, 4 brief templates, 5-min video, tech
report) → fixed-scope pilot in one MoF unit → annual support (data/model
updates, Arabic tuning, training). Cost drivers only: team time, self-hosted
GPU/CPU for OCR/embeddings (BGE-M3), storage; OSS licenses MIT/Apache/BSD
preferred (AGPL/custom gated by legal review). Pricing after pilot scope —
deliberately no fabricated EGP figures.

## 5. Risks / IP / privacy
Hallucinated extraction → frozen JSON schema + verbatim-quote grounding +
human review queue. False precision → intervals + assumption labels +
published backtests. Sensitive data → **public sources only**, self-host
option, RBAC, audit log; no automated decisions. Arabic OCR → dual engine
(Docling/Tesseract-ara) + table cross-check + confidence routing. IP: our
integration, schemas, Arabic tuning, accountability loop; upstream OSS
notices retained. Political misuse → alternatives always plural, human
sign-off, full audit trail.

## 6. Five-minute demo script
0:00 Hook — "+$10 oil: what does it cost us?" (presentation slide 1, vote).
0:30 Explorer — inflation 33.9% (2023) → 14.1% (2025); energy flip −23%→+26%.
1:30 Gap alert — WDI fiscal data missing/stale; IMF debt 86.8%; MoF = authority.
2:15 Accountability — backtest table, MAE 6.12pp inflation, log file opened.
3:15 Chaos sliders — oil/rates/FX live, assumption box opened, coefficient changed.
4:15 Brief — AR 1-page, 3 alternatives, evidence annex. 4:50 Close —
"Compass remembers, scores, shows its math. The decision stays human."
Fallback: screenshots in prototype/screenshots/ if live demo fails.

## 7. Team (fill before submit — do not submit with placeholders)
| Name | Role | Proof |
|---|---|---|
| [ ] | Macro-fiscal domain | [ ] |
| [ ] | Arabic NLP / document AI | [ ] |
| [ ] | Data engineering | [ ] |
| [ ] | Product / presentation | [ ] |

## 8. Submission checklist (deadline 17 Dec 2026)
- [ ] Team names/roles filled (3–5 members)  - [ ] Concept note AR/EN pasted
- [ ] presentation.html rehearsed aloud ×2 (8-min script in notes, key N)
- [ ] Demo run from clean checkout: `python3 compass.py --demo && python3 -m unittest`
- [ ] 5-min video recorded (script §6)  - [ ] Repo/folder links checked
- [ ] No placeholder text anywhere  - [ ] Q&A armor: cost / why-not-chatbot / data-privacy
