"""QIMA future-price scenarios — bands, never false precision.

Method (transparent, sourced, adjustable):
nominal growth/yr = inflation pass-through + location/infrastructure premium
                    + EGP-depreciation hedge effect - supply/handover pressure
Scenario ranges anchored to published Egypt market analyses (see DRIVERS
sources): resale base 8-14%/yr, upside 20-30%, downside 0-5% (RE/MAX Jareed
2025-2027 scenario framework); 2026 price-rise expectations 10-15% in
several market reports. These are scenario assumptions, not guarantees.
Output: per-year low/base/high nominal value + inflation-adjusted (real)
base value, so nominal illusion is visible.
"""

DRIVERS = [
    dict(driver="الموقع والبنية التحتية (Location & infrastructure)",
         effect="الأقوى في بياناتنا: district_g وcity وcompound_g أعلى عوامل SHAP",
         detail="قرب المترو/المحاور/الجامعات/المولات، واكتمال مرافق المدينة الجديدة "
                "(العاصمة الإدارية، زايد الجديدة، رأس الحكمة) يرفع علاوة الموقع."),
    dict(driver="التضخم وتكلفة البناء (Inflation & construction cost)",
         effect="يرفع سعر الاستبدال: حديد وأسمنت وتشطيبات مستوردة جزئيًا",
         detail="تضخم حضري بلغ ~38% في 2023 ثم نزل لنطاق 12-15% في 2025؛ "
                "المطور يسعّر على تكلفة مستقبلية متوقعة لا تكلفة اليوم."),
    dict(driver="سعر صرف الجنيه (EGP/USD)",
         effect="العقار تحوط جزئي ضد العملة؛ مدخلات مستوردة وطلب خليجي/مغتربين",
         detail="تحرير مارس 2024 نقل الدولار من ~31 إلى أواخر الأربعينات؛ "
                "أسعار غرب القاهرة تتبع الدولار أكثر من مؤشر الأسعار."),
    dict(driver="أسعار الفائدة (CBE rates)",
         effect="خفض الفائدة يقلل جاذبية الشهادات ويرفع الطلب، ويقلص خصم التقسيط الخفي",
         detail="ذروة إيداع 27.25% في 2024 ثم خفض متتالٍ من أبريل 2025؛ "
                "خطط 8-12 سنة تحمل تكلفة تمويل داخل السعر الاسمي."),
    dict(driver="العرض والتسليمات (Supply & handovers)",
         effect="موجات تسليم كبيرة تضغط على إعادة البيع لا على قوائم المطور",
         detail="مخزون القاهرة السكني ~333 ألف وحدة وخط تسليمات بعشرات الآلاف؛ "
                "الندرة في الكمبوندات الناضجة تحمي السعر."),
    dict(driver="الطلب الديموغرافي (Demographics)",
         effect="~2.5 مليون نسمة/سنة ونحو مليون زيجة = طلب سكني هيكلي",
         detail="طلب حقيقي للسكن والاستخدام، مع تراجع الشراء للمضاربة قصيرة الأجل "
                "لصالح التسليم والسمعة والعائد الإيجاري."),
    dict(driver="التشطيب والجاهزية والسمعة (Finishing, readiness, developer)",
         effect="الجاهز للسكن يباع بعلاوة؛ اسم المطور وسجل التسليم يرفعان السيولة",
         detail="في بياناتنا finish وcompletion ضمن أهم عوامل SHAP؛ "
                "المشتري يدفع مقابل اليقين لا المساحة فقط."),
    dict(driver="العائد الإيجاري والسيولة (Rental yield & liquidity)",
         effect="عائد إجمالي ~5-8% في القاهرة يدعم القيمة كأصل مدر للدخل",
         detail="كلما ارتفع الإيجار الفعلي وقصر زمن إعادة البيع، ارتفعت القيمة "
                "العادلة حتى لو ثبت سعر المتر الاسمي."),
]

SOURCES = [
    "RE/MAX Jareed — Buy Now or Wait in Sheikh Zayed? 2025-2027 Forecast (scenario ranges)",
    "Aqary/Beta — Egypt property market Q1 2026 analysis (volumes, 10-15% 2026 expectations)",
    "Banker News — CBE cuts to 22% deposit Aug 2025, inflation 13.9% Jul 2025",
    "Realting — Egypt Real Estate Investment 2026 (inflation 11.9% Jan 2026, Cairo yield ~8.3%)",
    "QIMA data card: 850 real listings, SHAP importance in artifacts/shap.json",
]

# annual nominal growth ranges (low, base, high) by scenario
SCENARIOS = {
    "conservative": dict(low=0.00, base=0.05, high=0.08,
                         label="متحفظ: جنيه مستقر + تسليمات كثيفة"),
    "base": dict(low=0.08, base=0.11, high=0.14,
                 label="أساسي: تضخم 12-16% + خفض فائدة تدريجي"),
    "upside": dict(low=0.20, base=0.25, high=0.30,
                   label="صاعد: ضغط عملة/تدفقات خليجية قوية"),
}
# location premium added to base growth (labelled assumption, pp/yr)
CITY_PREMIUM = {"New Cairo": 0.01, "Sheikh Zayed": 0.01, "North Coast": 0.015,
                "New Capital": 0.01, "Mostakbal City": 0.01, "Madinaty": 0.005,
                "6th of October": 0.0, "Cairo": 0.0, "Alexandria": 0.0,
                "Ain Sokhna": 0.005, "Red Sea": 0.005, "Giza": 0.0}


def forecast(value_egp, years=5, city="New Cairo", inflation=0.13):
    premium = CITY_PREMIUM.get(city, 0.0)
    out = {}
    for name, s in SCENARIOS.items():
        rows = []
        for yr in range(1, years + 1):
            lo = value_egp * (1 + s["low"] + premium) ** yr
            ba = value_egp * (1 + s["base"] + premium) ** yr
            hi = value_egp * (1 + s["high"] + premium) ** yr
            real = ba / (1 + inflation) ** yr
            rows.append(dict(year=yr, low_egp=round(lo), base_egp=round(ba),
                             high_egp=round(hi), base_real_egp=round(real)))
        out[name] = dict(label=s["label"],
                         annual_growth_pct=dict(
                             low=round(100 * (s["low"] + premium), 1),
                             base=round(100 * (s["base"] + premium), 1),
                             high=round(100 * (s["high"] + premium), 1)),
                         years=rows)
    return dict(value_now_egp=round(value_egp), city=city,
                location_premium_pp=round(100 * premium, 1),
                inflation_assumption_pct=round(100 * inflation, 1),
                scenarios=out, sources=SOURCES,
                disclaimer="Scenario bands from published ranges + labelled "
                           "assumptions. Not a price guarantee; nominal growth "
                           "must be read against inflation (base_real_egp).")
