# Concept Note — TAX-02 Smart Tax Assistant (ready to paste)

## العربية

**الاسم:** ميزان (MIZAN) — المساعد الضريبي الموثّق: «مصدر أو صمت»

**المشكلة:** غيّرت حزمتا التيسيرات الضريبية (قوانين 5 و6 و7 لسنة 2025، ثم 148–155 لسنة 2026) القواعد مرتين خلال 18 شهرًا، وبعض النوافذ انتهت بالفعل (قانون 5) وأخرى تغلق قريبًا (لجان إنهاء المنازعات حتى 31 ديسمبر 2026). المواطن يسأل بالعامية المصرية، والروبوتات العامة قد تخترع نسبة أو موعدًا، ومراكز الاتصال تكرر الإجابات نفسها.

**الحل:** مساعد يجيب بالعربية الفصحى المبسطة (واختياريًا بالعامية، وبالإنجليزية للمستثمرين الأجانب) عن أسئلة بالعامية المصرية، **فقط** من مصادر معتمدة، مع مرجع وتاريخ نفاذ في كل إجابة، وتحذير عند انتهاء أي تيسير، وتنبيه أن الإجابة ليست قرارًا ملزمًا. إن لم يوجد مصدر يغطي السؤال، يعتذر المساعد ويطلب توضيحًا أو يحوّل لموظف مختص مع ملخص المحادثة — لا يخمّن أبدًا.

**ما يميّزه:** (1) عقد «مصدر أو صمت»: لا إجابة دون مرجع سارٍ. (2) محرك انتهاء: كل تيسير له تاريخ نفاذ وانتهاء وحالة. (3) أدوات قرار حتمية: فحص أهلية النظام المبسط للمشروعات حتى 20 مليون جنيه وتقدير استرشادي مُعلَّم بوضوح، دون أن يحسب النموذج اللغوي أي ضريبة. (4) إدخال نصي/صوتي/ملف/مسح ضوئي، وثلاثة أسئلة متابعة مقترحة. (5) خصوصية بالتصميم: لا رقم قومي ولا رقم تسجيل ضريبي (قانون 151 لسنة 2020)، ونماذج مفتوحة مستضافة ذاتيًا. (6) وضعان: خارجي للممولين والمستثمرين، وداخلي لدعم موظفي المصلحة، من قاعدة معرفة واحدة. (7) تحديث المعرفة دون إعادة بناء، ولوحة بأسئلة المواطنين الأكثر تكرارًا. النطاق ضريبي فقط (لا جمارك)، وجاهز للتكامل مع موقع المصلحة ومركز الاتصال دون اتصال بأنظمة حقيقية أثناء المسابقة.

**الأثر والجدوى:** رفع الاستفادة من التيسيرات قبل انتهائها، وتقليل الأسئلة المتكررة، وإجابات موحدة قابلة للتدقيق. يُبنى على مكونات مفتوحة المصدر برخص سماحية (Haystack وQdrant وBGE-M3 وCAMeL Tools)، ويوجد نموذج أولي عامل يثبت العقد. في المرحلة الثانية (10 يناير – 4 فبراير 2027) نقدّم MVP وفيديو 5 دقائق وتقريرًا فنيًا.

## English

**Name:** MIZAN — the verified tax assistant: "Citation or Silence"

**Problem:** Two facilitation packages (Laws 5, 6, 7/2025, then 148–155/2026) changed the rules twice in 18 months; some windows have already expired (Law 5) and others close soon (dispute-settlement committees until 31 Dec 2026). Citizens ask in Egyptian dialect, generic chatbots may invent a rate or a deadline, and call centers repeat the same answers.

**Solution:** An assistant that answers Egyptian-dialect questions in simplified Fusha (optionally Egyptian dialect, and English for foreign investors), **only** from approved sources, with a citation and effective date on every answer, an expiry warning when a facilitation has lapsed, and a clear disclaimer that the answer is not a binding ruling. If no approved source covers the question, it declines, asks for clarification, or escalates to a human officer with a conversation summary — it never guesses.

**Differentiation:** (1) Citation-or-silence contract: no answer without a valid source. (2) Expiry engine: every facilitation carries effective/expiry dates and status. (3) Deterministic decision tools: eligibility check for the simplified system (turnover ≤ EGP 20M) and a clearly labelled illustrative estimate — the language model never computes tax. (4) Text/voice/file/scan input and three suggested follow-ups. (5) Privacy by design: no national ID or tax registration number (Law 151/2020), self-hosted open models. (6) Two modes — external for taxpayers/investors, internal for ETA staff — over one knowledge base. (7) Knowledge updates without rebuilding, plus a frequent-questions dashboard. Tax scope only (not customs), integration-ready for the ETA website/call center, with no connection to real ETA systems during the competition.

**Impact & feasibility:** Higher facilitation uptake before deadlines lapse, fewer repetitive enquiries, and consistent auditable answers. Built on permissively licensed open source (Haystack, Qdrant, BGE-M3, CAMeL Tools), with a runnable prototype proving the contract. Phase 2 (10 Jan – 4 Feb 2027): MVP + 5-minute video + technical report.
