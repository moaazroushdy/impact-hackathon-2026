# Concept Note — DEC-03 Decision Compass (paste-ready)

## English
**Title:** Decision Compass (بوصلة القرار) — Institutional Memory, Forecast
Accountability & Transparent Scenarios for Egyptian Public Finance

**Problem.** Egypt's Ministry of Finance must absorb a flood of Arabic and
English reports — IMF, World Bank, investment banks, think tanks — while
recalling past analysis, detecting gaps and shifts, and forecasting what global
shocks mean for the budget. Today that recall is manual, slow, and unaudited:
nobody can quickly answer "what did we forecast last time, who was right, and
what does +$10 oil do to our deficit?"

**Solution.** Decision Compass is a smart assistant (not a replacement) built
on five loops: (1) ingestion of past and new public reports AR/EN with document
AI and Arabic OCR; (2) structured claim/forecast extraction where every claim
carries provenance — institution, value, horizon, page, verbatim quote;
(3) a forecast-vs-actual tracker that scores every forecast when MoF/CAPMAS/CBE
actuals land, building institutional credibility weights; (4) a transparent
scenario engine linking oil, global interest rates, EGP and commodity prices to
budget sensitivities, with labelled assumptions and uncertainty intervals;
(5) an AR/EN brief generator producing a 1-page decision brief with three
alternatives, an evidence annex, and indicator dashboards. Gap detection flags
missing or stale series — we verified live that World Bank data returned no Egypt
cash-deficit series, proving MoF's monthly report must be the authority.

**Data.** Public only: MoF monthly financial report indicators, IMF, World
Bank, CBE, CAPMAS and other government/international public reports.

**MVP (Phase 2).** 24 months of MoF reports + IMF/WB Egypt corpus, claim store
with provenance UI, seeded forecast tracker, oil/rates/FX scenario engine, and
the track's four example reports as brief templates, with a 5-minute demo video
and technical report. A working prototype already fetches live World Bank
indicators for Egypt and generates bilingual scenario briefs.

**Impact.** Briefs in under an hour instead of days; every number traceable;
forecasts that learn. The decision stays human — Compass remembers, scores,
and shows its math.

**Team.** [Names, roles: macro-fiscal domain, Arabic NLP, data engineering, product.]

---

## العربية
**العنوان:** بوصلة القرار — ذاكرة مؤسسية ومحاسبة توقعات وسيناريوهات شفافة
للمالية العامة المصرية

**المشكلة.** تحتاج وزارة المالية إلى استيعاب سيل من التقارير العربية
والإنجليزية — صندوق النقد والبنك الدولي وبنوك الاستثمار ومراكز الفكر — مع
استدعاء التحليلات السابقة، وكشف الفجوات والتحولات، والتنبؤ بأثر الصدمات
العالمية على الموازنة. اليوم هذا الاستدعاء يدوي وبطيء وغير قابل للتدقيق:
لا أحد يستطيع أن يجيب سريعًا عن «ماذا توقعنا في المرة الماضية؟ ومن كان
مصيبًا؟ وما أثر ارتفاع النفط ١٠ دولارات على عجزنا؟»

**الحل.** بوصلة القرار مساعد ذكي (لا بديل عن صانع القرار) يقوم على خمس
حلقات: (١) استيعاب التقارير العامة السابقة والجديدة بالعربية والإنجليزية
بذكاء المستندات والتعرف الضوئي العربي؛ (٢) استخراج منظم للادعاءات
والتوقعات بحيث يحمل كل ادعاء مصدره — المؤسسة والقيمة والأفق والصفحة
والاقتباس الحرفي؛ (٣) متعقّب «التوقع مقابل الفعلي» يقيّم كل توقع عند صدور
البيانات الفعلية من وزارة المالية والجهاز المركزي للتعبئة والإحصاء والبنك
المركزي، فيبني أوزان مصداقية مؤسسية؛ (٤) محرك سيناريوهات شفاف يربط النفط
وأسعار الفائدة العالمية والجنيه وأسعار السلع بحساسيات الموازنة، بافتراضات
مُعلنة وفترات عدم يقين؛ (٥) مولّد تقارير بالعربية والإنجليزية ينتج مذكرة
قرار من صفحة واحدة بثلاثة بدائل وملحق أدلة ولوحات مؤشرات. وكشف الفجوات
ينبّه للسلاسل المفقودة أو القديمة — وقد تحققنا فعليًا أن بيانات البنك
الدولي لم تُرجع سلسلة عجز مصر النقدي، ما يثبت أن التقرير المالي الشهري
للوزارة هو المرجع المعتمد.

**البيانات.** عامة فقط: مؤشرات التقرير المالي الشهري لوزارة المالية،
وصندوق النقد، والبنك الدولي، والبنك المركزي، والجهاز المركزي للتعبئة
والإحصاء، وغيرها من التقارير العامة الحكومية والدولية.

**النموذج الأولي (المرحلة الثانية).** ٢٤ شهرًا من تقارير الوزارة + تقارير
صندوق النقد والبنك الدولي عن مصر، ومخزن ادعاءات بواجهة تتبع المصدر،
ومتعقّب توقعات مُهيأ، ومحرك سيناريوهات للنفط والفائدة وسعر الصرف،
والتقارير الأربعة الواردة في المسار كقوالب، مع فيديو عرض ٥ دقائق وتقرير
فني. ويوجد نموذج عامل يجلب مؤشرات حية لمصر من البنك الدولي ويولّد مذكرات
سيناريو ثنائية اللغة.

**الأثر.** مذكرات في أقل من ساعة بدل أيام؛ وكل رقم قابل للتتبع؛ وتوقعات
تتعلم من أخطائها. القرار يبقى بشريًا — البوصلة تتذكر وتقيّم وتُظهر حسابها.

**الفريق.** [الأسماء والأدوار: اقتصاد كلي ومالية عامة، معالجة لغة عربية، هندسة بيانات، منتج.]

---
## Evidence update (2026-12-14, verified — paste with concept note)
Real data already pulled: 25,136 WDI observations / 1,368 Egypt indicators
(2000–2025), IMF WEO 282 obs (debt 86.8% GDP 2025), EIA Brent, peers
MAR/JOR/TUN. Fiscal-gap proof: WDI cash deficit = 0 Egypt values; central-gov
debt only 2007; revenue/expense end 2015. Backtest (expanding window, zero
lookahead): inflation AR(1) MAE 6.12pp, growth 1.16pp (2008–2025, n=18).
Prototype: indicator explorer + scenario what-if + accountability log,
9 unit tests, screenshots. Details: data/DATA_CARD.md, GITHUB_RESEARCH.md,
submission/SUBMISSION.md.
