#!/usr/bin/env python3
"""
Mizan | ميزان — Smart Tax Assistant prototype (TAX-02, ITIDA Impact Hackathon 2026)
Python stdlib only. TF-IDF retrieval over a small, clearly-labelled knowledge base.

IMPORTANT: Knowledge entries are SUMMARIES for demonstration, not official law text.
Every entry must be verified against the official source (eta.gov.eg / Official Gazette)
before any real use. Answers are general information, not a binding tax ruling.
No personal data is requested, stored, or needed (Law 151/2020 privacy by design).
"""
import argparse, math, re, sys
from collections import Counter
from datetime import date

DISCLAIMER_AR = "تنبيه: هذه معلومات عامة مبسطة وليست فتوى أو قرارًا ضريبيًا ملزمًا. تحقق من النص الرسمي أو اسأل موظفًا مختصًا قبل أي إجراء."
DISCLAIMER_EN = "Disclaimer: general simplified information only — not a binding tax ruling. Verify against the official text or ask a qualified officer before acting."

# Each entry: summary (NOT law text), source, effective date, expiry (None = no known expiry in scope)
KB = [
 dict(id="law6-eligibility", topic="simplified",
   title_ar="النظام المبسط — من يستفيد؟ (قانون 6 لسنة 2025)",
   title_en="Simplified system — who qualifies? (Law 6/2025)",
   keywords="نظام مبسط مشروعات صغيرة حجم اعمال 20 مليون عشرين مليون اهلية استفادة simplified turnover 20 million eligible small business law 6",
   body_ar="ملخص: يستهدف القانون المشروعات التي لا يتجاوز حجم أعمالها السنوي 20 مليون جنيه، بشرط تقديم طلب الاستفادة، وتقديم الإقرارات في مواعيدها، والانضمام للمنظومات الإلكترونية (الفاتورة/الإيصال الإلكتروني) حسب مراحل الإلزام. توجد استثناءات (مثل بعض الأنشطة الاستشارية المهنية المركزة على عميل أو عميلين) — تحقق من النص الرسمي.",
   body_en="Summary: targets projects with annual turnover up to EGP 20 million, subject to applying, filing on time, and joining e-invoice/e-receipt systems per mandatory phases. Exclusions exist (e.g. certain consultancy activities concentrated on one/two clients) — verify official text.",
   source="Law 6/2025 — ETA PDF: https://eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf",
   effective="2025-02-13", expiry=None, status="in-force (verify)"),
 dict(id="law6-rates", topic="simplified",
   title_ar="النظام المبسط — النسب على حجم الأعمال (قانون 6 لسنة 2025)",
   title_en="Simplified system — turnover rates (Law 6/2025)",
   keywords="نسب ضريبة مبسطة 0.4 0.5 0.75 1 1.5 شرائح حجم اعمال rates bands percent turnover",
   body_ar="ملخص الشرائح (على كامل حجم الأعمال، لا تصاعدية): أقل من 500 ألف: 0.4% | 500 ألف–أقل من 2 مليون: 0.5% | 2–أقل من 3 ملايين: 0.75% | 3–أقل من 10 ملايين: 1% | 10–20 مليون: 1.5%. تجاوز الحد مرة واحدة بما لا يزيد عن 20% خلال خمس سنوات قد يبقي المشروع عند 1.5% — تحقق من النص الرسمي.",
   body_en="Summary bands (flat on full turnover, not progressive): <EGP 500k: 0.4% | 500k–<2M: 0.5% | 2–<3M: 0.75% | 3–<10M: 1% | 10–20M: 1.5%. A one-time overshoot up to 20% within five years may keep the project at 1.5% — verify official text.",
   source="Law 6/2025 — ETA PDF: https://eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf",
   effective="2025-02-13", expiry=None, status="in-force (verify)"),
 dict(id="law6-exemptions", topic="simplified",
   title_ar="النظام المبسط — إعفاءات وتيسيرات (قانون 6 لسنة 2025)",
   title_en="Simplified system — exemptions & facilitations (Law 6/2025)",
   keywords="اعفاء دمغة رسم تنمية توثيق شهر ارباح راسمالية توزيعات خصم دفعات مقدمة exemptions stamp duty dividends withholding",
   body_ar="ملخص: إعفاءات تشمل ضريبة الدمغة ورسم تنمية الموارد ورسوم توثيق/شهر عقود التأسيس والتسهيلات والرهون وتسجيل الأراضي اللازمة، وضريبة الأرباح الرأسمالية على التصرف في الأصول الثابتة، وضريبة توزيعات الأرباح، والخروج من نظامي الخصم تحت حساب الضريبة والدفعات المقدمة، مع التزامات مبسطة (منها قيمة مضافة ربع سنوية بحسب الملخصات) — تحقق من النص الرسمي وشروطه.",
   body_en="Summary: exemptions include stamp duty, state resource development fee, notarisation/registration fees for formation/credit/mortgage/land contracts, capital-gains tax on fixed-asset disposal, dividend tax, and exit from withholding/advance payments, with simplified obligations (incl. quarterly VAT per summaries) — verify official text and conditions.",
   source="Law 6/2025 — ETA PDF: https://eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf",
   effective="2025-02-13", expiry=None, status="in-force (verify)"),
 dict(id="law5-expired", topic="settlement",
   title_ar="تسوية أوضاع بعض الممولين (قانون 5 لسنة 2025) — نوافذ منتهية",
   title_en="Settlement of certain taxpayers (Law 5/2025) — windows expired",
   keywords="قانون 5 تسوية غير مسجلين فترات سابقة اقرارات معدلة منازعات law 5 settlement unregistered expired",
   body_ar="ملخص مع تحذير انتهاء: أتاح القانون لغير المسجلين عدم المحاسبة عن فترات سابقة بشروط ومهل محددة، ونوافذ لتقديم إقرارات أصلية/معدلة وتسوية منازعات. هذه النوافذ الزمنية انتهت (الملخصات تشير لإغلاقها في 2025) — لا تعتمد عليها اليوم دون تحقق رسمي من أي مدّ لاحق. اسأل عن البدائل السارية مثل لجان إنهاء المنازعات.",
   body_en="Summary with expiry warning: allowed unregistered taxpayers non-assessment for prior periods under conditions/deadlines, plus windows for original/amended returns and dispute settlement. Those time windows have expired (summaries indicate closure in 2025) — do not rely on them today without official verification of any extension. Ask about live alternatives such as dispute-settlement committees.",
   source="Law 5/2025 (ETA / Official Gazette 12 Feb 2025) — verify current text at eta.gov.eg",
   effective="2025-02-13", expiry="2025-08-12 (reported closure — verify)", status="EXPIRED windows"),
 dict(id="law7-cap", topic="procedures",
   title_ar="سقف مقابل التأخير/الضريبة الإضافية 100% (قانون 7 لسنة 2025)",
   title_en="Late-payment / additional-tax cap at 100% (Law 7/2025)",
   keywords="مقابل تاخير ضريبة اضافية سقف 100 اصل الضريبة قانون 7 late payment cap additional tax 100",
   body_ar="ملخص: أضاف القانون مادة (45 مكررًا) لقانون الإجراءات الضريبية الموحد 206 لسنة 2020 بسقف: لا يتجاوز مقابل التأخير أو الضريبة الإضافية 100% من أصل الضريبة المستحقة — تحقق من النص الرسمي ونطاق التطبيق الزمني.",
   body_en="Summary: inserted Article 45 bis into Unified Tax Procedures Law 206/2020 capping late-payment charges / additional tax at 100% of the principal tax due — verify official text and temporal scope.",
   source="Law 7/2025 — ETA PDF: https://eta.gov.eg/sites/default/files/2025-02/law_no.7.of_.2025.pdf",
   effective="2025-02-13", expiry=None, status="in-force (verify)"),
 dict(id="law152-disputes", topic="disputes",
   title_ar="لجان إنهاء المنازعات الضريبية حتى 31 ديسمبر 2026 (قانون 152 لسنة 2026)",
   title_en="Tax dispute settlement committees until 31 Dec 2026 (Law 152/2026)",
   keywords="منازعات لجان انهاء قانون 152 79 2016 طلبات dispute settlement committees 152 deadline",
   body_ar="ملخص: جدّد القانون العمل بقانون 79 لسنة 2016 لإنهاء المنازعات الضريبية، وتستقبل اللجان طلبات جديدة حتى 31 ديسمبر 2026 بحسب الملخصات الرسمية/المهنية — الموعد قريب، تحقق فورًا من النص الرسمي وإجراءات التقديم.",
   body_en="Summary: renewed Law 79/2016 on ending tax disputes; committees accept new requests until 31 December 2026 per official/professional summaries — deadline is near, verify official text and filing procedure immediately.",
   source="Law 152/2026 — ETA PDF: https://eta.gov.eg/sites/default/files/2026-08/law.no_.152.of_.2026.pdf",
   effective="2026-07-29", expiry="2026-12-31 (new applications)", status="in-force, deadline near"),
 dict(id="law150-procedures", topic="procedures",
   title_ar="إجراءات: بطاقة ضريبية مؤقتة ودفاتر (قانون 150 لسنة 2026)",
   title_en="Procedures: temporary tax card & books (Law 150/2026)",
   keywords="بطاقة ضريبية مؤقتة ثمانية اشهر دفاتر سجلات قانون 150 اجراءات temporary tax card books records",
   body_ar="ملخص: تعديلات على قانون الإجراءات 206 لسنة 2020 منها إمكان إصدار بطاقة ضريبية مؤقتة (ثمانية أشهر بحسب الملخصات) لاستكمال التأسيس والترخيص، وأحكام بشأن إمساك الدفاتر مع مراعاة النظام المبسط — تحقق من النص الرسمي والتعليمات التنفيذية.",
   body_en="Summary: amendments to Procedures Law 206/2020 including a possible temporary tax card (eight months per summaries) to complete establishment/licensing, and bookkeeping provisions subject to the simplified regime — verify official text and executive instructions.",
   source="Law 150/2026 (Official Gazette 28 Jul 2026) — verify at eta.gov.eg",
   effective="2026-07-29", expiry=None, status="in-force (verify instructions)"),
 dict(id="law149-vat", topic="vat",
   title_ar="قيمة مضافة: تعديلات 2026 (قانون 149 لسنة 2026)",
   title_en="VAT: 2026 amendments (Law 149/2026)",
   keywords="قيمة مضافة ايجار وحدات اجهزة طبية غاز رد ضريبة قانون 149 vat leasing medical devices refund",
   body_ar="ملخص: تعديلات على قانون القيمة المضافة 67 لسنة 2016 تناولت بحسب الملخصات تأجير المباني/الوحدات لمزاولة نشاط، والأجهزة الطبية، والغاز الطبيعي، ورد الرصيد الدائن — التفاصيل والاستثناءات في النص الرسمي والقرارات التنفيذية، تحقق قبل التطبيق على حالتك.",
   body_en="Summary: amendments to VAT Law 67/2016 covering, per summaries, leasing of buildings/units for business activity, medical devices, natural gas, and credit-balance refunds — details/exceptions are in the official text and executive decisions; verify before applying to your case.",
   source="Law 149/2026 (Official Gazette 28 Jul 2026) — verify at eta.gov.eg",
   effective="2026-07-29", expiry=None, status="in-force (verify instructions)"),
 dict(id="law151-income", topic="income",
   title_ar="ضريبة دخل: تعديلات 2026 (قانون 151 لسنة 2026)",
   title_en="Income tax: 2026 amendments (Law 151/2026)",
   keywords="ضريبة دخل ديون معدومة تصرف عقاري 2.5 ارباح راسمالية اسهم توزيعات قانون 151 income bad debt real estate capital gains",
   body_ar="ملخص: تعديلات على قانون ضريبة الدخل 91 لسنة 2005 منها تقصير مدة إجراءات الديون المعدومة (من 18 إلى 12 شهرًا بحسب الملخصات)، وأحكام التصرف العقاري 2.5%، وأرباح رأسمالية/توزيعات، ومسار تسوية لبعض الفترات غير النهائية بشروط — تحقق من النص الرسمي، فبعض الأحكام مرتبطة بمواعيد ولوائح.",
   body_en="Summary: amendments to Income Tax Law 91/2005 including shortening bad-debt legal procedures (18→12 months per summaries), 2.5% real-estate disposal rules, capital gains/dividends, and a conditional settlement path for certain non-final periods — verify official text; some provisions depend on dates/regulations.",
   source="Law 151/2026 — ETA PDF: https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf",
   effective="2026-07-29", expiry=None, status="in-force (verify)"),
 dict(id="package2026-overview", topic="overview",
   title_ar="حزمة التيسيرات الثانية 2026 — خريطة القوانين 148–155",
   title_en="Second facilitation package 2026 — map of Laws 148–155",
   keywords="حزمة ثانية 148 149 150 151 152 153 154 155 رسم تنمية دمغة تامين صحي second package overview",
   body_ar="ملخص خريطة: 148 رسم تنمية الموارد | 149 قيمة مضافة | 150 إجراءات موحدة | 151 ضريبة دخل | 152 إنهاء منازعات | 153 ضريبة دمغة | 154 نسبة من أرباح شركات/جهات الدولة للخزانة (مرتبط بالمصلحة في نطاق المسابقة) | 155 تأمين صحي شامل (مساهمة 0.25% تُعامل كتكلفة واجبة الخصم بحسب الملخصات، نفاذ 3 أغسطس 2026). نُشرت الحزمة 28 يوليو 2026 ونفذت غالبًا 29 يوليو 2026 — تحقق من كل قانون على حدة.",
   body_en="Map summary: 148 resource development fee | 149 VAT | 150 unified procedures | 151 income tax | 152 dispute settlement | 153 stamp tax | 154 share of state-company profits to treasury (ETA-related in competition scope) | 155 comprehensive health insurance (0.25% contribution deductible per summaries, effective 3 Aug 2026). Published 28 Jul 2026, mostly effective 29 Jul 2026 — verify each law separately.",
   source="Laws 148–155/2026 (Official Gazette 28 Jul 2026) — verify each at eta.gov.eg",
   effective="2026-07-29", expiry=None, status="in-force (verify per law)"),
]

FOLLOWUPS = {
 "simplified": ["ما النسب حسب حجم أعمالي؟", "ما الإعفاءات في النظام المبسط؟", "هل أنا مؤهل للنظام المبسط؟ (جرّب: --eligibility)"],
 "settlement": ["ما بديل قانون 5 بعد انتهاء نوافذه؟", "كيف تعمل لجان إنهاء المنازعات؟", "ما سقف مقابل التأخير؟"],
 "disputes": ["ما آخر موعد لطلبات لجان المنازعات؟", "ما سقف مقابل التأخير؟", "حوّلني لموظف مختص مع ملخص المحادثة"],
 "procedures": ["ما البطاقة الضريبية المؤقتة؟", "ما سقف مقابل التأخير؟", "ما خريطة قوانين 148–155 لسنة 2026؟"],
 "vat": ["ما تعديلات القيمة المضافة 2026؟", "ما خريطة الحزمة الثانية؟", "حوّلني لموظف مختص"],
 "income": ["ما تعديلات ضريبة الدخل 2026؟", "ما النسب في النظام المبسط؟", "حوّلني لموظف مختص"],
 "overview": ["ما النظام المبسط للمشروعات الصغيرة؟", "ما آخر موعد للمنازعات؟", "ما سقف مقابل التأخير؟"],
}
DEFAULT_FOLLOWUPS = ["ما النظام المبسط للمشروعات حتى 20 مليون؟", "ما سقف مقابل التأخير؟", "ما آخر موعد للجان إنهاء المنازعات؟"]

def normalize(s):
    s = s.lower()
    s = re.sub(r"[\u064B-\u0652\u0640]", "", s)          # diacritics / tatweel
    s = s.translate(str.maketrans("إأآةىؤئ", "اااهيوي"))
    s = re.sub(r"[^\w\s.%]", " ", s)
    return [t for t in s.split() if len(t) > 1]

def build_index():
    docs = [normalize(e["title_ar"]+" "+e["title_en"]+" "+e["keywords"]+" "+e["body_ar"]+" "+e["body_en"]) for e in KB]
    df = Counter(t for d in docs for t in set(d))
    idf = {t: math.log((len(docs)+1)/(c+1))+1 for t, c in df.items()}
    vecs = []
    for d in docs:
        tf = Counter(d); v = {t: (1+math.log(n))*idf.get(t, 1) for t, n in tf.items()}
        vecs.append(v)
    return idf, vecs

IDF, VECS = build_index()

def cosine(qv, dv):
    num = sum(w*dv.get(t, 0) for t, w in qv.items())
    den = math.sqrt(sum(w*w for w in qv.values())) * math.sqrt(sum(w*w for w in dv.values()))
    return num/den if den else 0.0

PII = re.compile(r"\b\d{14}\b|\b\d{3}[- ]\d{3}[- ]\d{3}\b")  # national ID-like / tax-reg-like patterns

def is_english(q):
    return len(re.findall(r"[A-Za-z]", q)) > len(re.findall(r"[\u0600-\u06FF]", q))

def answer(q, today=None):
    today = today or date.today()
    en = is_english(q)
    if PII.search(q.replace(" ", " ").replace("-", "-")):
        return ("⛔ Privacy guard: please do NOT share a national ID or tax registration number. "
                "Mizan needs no personal data (Law 151/2020). Re-ask without identifiers.\n"
                "⛔ حماية الخصوصية: لا تشارك الرقم القومي أو رقم التسجيل الضريبي. ميزان لا يحتاج أي بيانات شخصية (قانون 151 لسنة 2020). أعد السؤال دون معرّفات.")
    toks = normalize(q)
    qv = {t: (1+math.log(n))*IDF.get(t, 1.5) for t, n in Counter(toks).items()}
    def score(v, e):
        s = cosine(qv, v)
        # explicit law-number mention is a strong signal (e.g. "قانون 5")
        for m in re.findall(r"(?:قانون|law)\s*(\d{1,3})", q.lower()):
            if re.search(rf"(?:قانون|law)\s*{m}\b", (e["title_ar"] + " " + e["title_en"] + " " + e["keywords"]).lower()):
                s += 0.25
        return s
    scored = sorted(((score(v, e), e) for v, e in zip(VECS, KB)), key=lambda x: -x[0])
    best, entry = scored[0]
    if best < 0.08:  # decline + clarify + escalate (citation-or-silence)
        return "\n".join([
            "🤔 لا أجد مصدرًا معتمدًا يغطي هذا السؤال في قاعدة المعرفة الحالية، ولن أخمّن." if not en
            else "🤔 No approved source in the current knowledge base covers this, and I will not guess.",
            "وضّح: هل سؤالك عن النظام المبسط، المنازعات، القيمة المضافة، أم الإجراءات؟" if not en
            else "Please clarify: simplified system, disputes, VAT, or procedures?",
            f"📋 Escalation summary for human officer / ملخص للتحويل لموظف: question='{q}' | topic=uncovered | date={today} | no personal data collected",
            "أسئلة مقترحة: " + " | ".join(DEFAULT_FOLLOWUPS),
            DISCLAIMER_EN if en else DISCLAIMER_AR])
    warn = ""
    if "EXPIRED" in entry["status"]:
        warn = "\n⚠️ تحذير انتهاء: هذه التيسيرات/النوافذ منتهية — لا تعتمد عليها دون تحقق رسمي." if not en else "\n⚠️ EXPIRY WARNING: these windows have expired — do not rely on them without official verification."
    elif entry["expiry"]:
        warn = f"\n⏳ موعد مهم: {entry['expiry']} — تحقق من النص الرسمي قبل فواته." if not en else f"\n⏳ Deadline: {entry['expiry']} — verify official text before it passes."
    body = entry["body_en"] if en else entry["body_ar"]
    title = entry["title_en"] if en else entry["title_ar"]
    return "\n".join([
        f"📌 {title}  [match {best:.2f}]",
        body + warn,
        f"📚 المصدر/Source: {entry['source']}",
        f"🗓️ تاريخ النفاذ/Effective: {entry['effective']} | الحالة/Status: {entry['status']}" + (f" | انتهاء/Expiry: {entry['expiry']}" if entry["expiry"] else ""),
        "💡 أسئلة متابعة: " + " | ".join(FOLLOWUPS.get(entry["topic"], DEFAULT_FOLLOWUPS)),
        DISCLAIMER_EN if en else DISCLAIMER_AR])

BANDS = [(500_000, 0.004), (2_000_000, 0.005), (3_000_000, 0.0075), (10_000_000, 0.01), (20_000_000, 0.015)]

def eligibility(turnover, consultancy_concentrated=False, e_invoice=True, files_on_time=True):
    """Decision tree for Law 6/2025 simplified system + ILLUSTRATIVE estimate."""
    reasons, ok = [], True
    if turnover <= 0: return "أدخل حجم أعمال سنوي موجبًا بالجنيه."
    if turnover > 20_000_000:
        ok = False; reasons.append(f"حجم الأعمال {turnover:,.0f} ج.م يتجاوز حد 20 مليون ج.م (مع ملاحظة تجاوز مرة واحدة ≤20% لمن هم داخل النظام أصلًا — تحقق رسميًا).")
    else:
        reasons.append(f"حجم الأعمال {turnover:,.0f} ج.م داخل حد 20 مليون ج.م ✔")
    if consultancy_concentrated:
        ok = False; reasons.append("نشاط استشاري مهني مركّز على عميل/عميلين (≥90% بحسب الملخصات): استثناء محتمل ✘ — تحقق رسميًا.")
    if not e_invoice:
        ok = False; reasons.append("غير منضم للفاتورة/الإيصال الإلكتروني: شرط أساسي ✘")
    else: reasons.append("منضم للمنظومات الإلكترونية ✔")
    if not files_on_time:
        ok = False; reasons.append("لا يقدّم الإقرارات في مواعيدها: شرط أساسي ✘")
    else: reasons.append("يقدّم الإقرارات في مواعيدها ✔")
    rate = next((r for cap, r in BANDS if turnover < cap or (cap == 20_000_000 and turnover <= cap)), None)
    est = turnover * rate if rate else None
    lines = ["🧭 فحص أهلية النظام المبسط (قانون 6 لسنة 2025) — قرار استرشادي فقط:"]
    lines += ["- " + r for r in reasons]
    lines.append("✅ النتيجة الاسترشادية: يبدو مؤهلًا مبدئيًا (قدّم طلب الاستفادة وتحقق رسميًا)." if ok
                 else "❌ النتيجة الاسترشادية: غير مؤهل حاليًا / يحتاج استيفاء الشروط أعلاه.")
    if est is not None and turnover <= 20_000_000:
        lines.append(f"💰 تقدير استرشادي فقط (Illustrative): الشريحة {rate*100:g}% × {turnover:,.0f} = {est:,.0f} ج.م/سنة تقريبًا. ليس حسابًا ملزمًا ولا يشمل ضرائب أخرى.")
    lines += ["📚 المصدر: Law 6/2025 — https://eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf | نفاذ: 2025-02-13",
              "💡 أسئلة متابعة: " + " | ".join(FOLLOWUPS["simplified"]), DISCLAIMER_AR]
    return "\n".join(lines)

def demo():
    for q in ["أنا مشروع صغير حجم أعمالي ٤ مليون، إيه النظام المبسط ونسبته؟".replace("٤", "4"),
              "What is the cap on late payment charges?",
              "هل لسه أقدر أستفيد من قانون 5 لتسوية الفترات القديمة؟",
              "إيه آخر موعد للجان إنهاء المنازعات؟",
              "ازاي أعمل تأشيرة سفر لأمريكا؟"]:
        print("\n❓", q); print(answer(q))
    print("\n" + eligibility(4_000_000))
    print("\n" + eligibility(25_000_000, e_invoice=False))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Mizan smart tax assistant prototype (stdlib only)")
    ap.add_argument("question", nargs="*", help="question in Arabic (Egyptian dialect OK) or English")
    ap.add_argument("--eligibility", type=float, metavar="TURNOVER_EGP")
    ap.add_argument("--consultancy-concentrated", action="store_true")
    ap.add_argument("--no-e-invoice", action="store_true")
    ap.add_argument("--late-filing", action="store_true")
    ap.add_argument("--demo", action="store_true")
    a = ap.parse_args()
    if a.demo: demo()
    elif a.eligibility is not None:
        print(eligibility(a.eligibility, a.consultancy_concentrated, not a.no_e_invoice, not a.late_filing))
    elif a.question: print(answer(" ".join(a.question)))
    else:
        print("Mizan | ميزان — اكتب سؤالك (عربي/English)، أو 'exit'. لا تشارك رقمًا قوميًا أو رقم تسجيل ضريبي.")
        while True:
            try: q = input("\n❓ ").strip()
            except (EOFError, KeyboardInterrupt): break
            if q.lower() in ("exit", "quit", "خروج"): break
            if q: print(answer(q))
