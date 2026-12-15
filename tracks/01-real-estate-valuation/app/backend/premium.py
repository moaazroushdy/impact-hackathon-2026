"""Distinctive / luxury adjustments for QIMA.

The 850-listing source has no corner, view, floor, garden, pool or
beachfront fields, so these cannot honestly be learned from it.  They are
therefore applied as a *separate, labelled assumption layer* on top of the
model+comparables base price: every adjustment is returned to the UI with
its percentage and reason, the stacked multiplier is bounded (so ticking
every box cannot explode the price), and the final price itself is never
capped or clipped -- a North Coast / New Capital villa can and does value
above EGP 100,000,000 when area x price/m2 says so.

Percentages are conservative Egyptian-market appraisal rules of thumb for
the hackathon prototype, to be replaced by hedonic coefficients once a
source with these fields (Aqarmap/Property Finder partnership) is added.
"""

LOCATION_TYPES = ["Unknown", "Compound", "District", "New City", "Standalone"]
VIEWS = ["Unknown", "Beachfront", "Sea", "Lagoon", "Lake", "Golf",
         "Park", "Garden", "Landscape", "Street", "Internal"]

# view -> (pct, Arabic label). Beachfront already implies sea, so it is the
# single largest view premium rather than stacking sea+beachfront.
VIEW_PCT = {
    "Beachfront": (0.18, "صف أول على البحر (بيتش فرونت)"),
    "Sea": (0.12, "فيو بحر"),
    "Lagoon": (0.08, "فيو لاجون"),
    "Lake": (0.08, "فيو بحيرة"),
    "Golf": (0.07, "فيو جولف"),
    "Park": (0.05, "فيو حديقة/بارك"),
    "Garden": (0.04, "فيو حديقة داخلية"),
    "Landscape": (0.04, "فيو لاندسكيب"),
    "Street": (0.0, "فيو شارع"),
    "Internal": (-0.02, "فيو داخلي"),
}

BOOL_PCT = [
    ("corner", 0.04, "ناصية (كورنر)"),
    ("distinctive", 0.05, "عقار مميز / موقع مميز داخل المشروع"),
    ("private_pool", 0.04, "حمّام سباحة خاص"),
    ("private_garden", 0.03, "حديقة خاصة"),
    ("roof_terrace", 0.03, "روف / تراس خاص"),
    ("basement", 0.02, "بدروم"),
    ("maid_room", 0.015, "غرفة مربية"),
    ("driver_room", 0.01, "غرفة سائق"),
    ("main_road", 0.02, "على طريق رئيسي / محور"),
]

MULT_MIN, MULT_MAX = 0.82, 1.55
GARDEN_PPM_SHARE = 0.25   # extra garden m2 valued at 25% of built ppm
LAND_PPM_SHARE = 0.35     # land above built area at 35% of built ppm


def premium_adjustments(body):
    """body: PredictIn-like object -> (multiplier, [adjustment dicts]).

    Location type is context the model mostly already prices through
    city/compound, so it only adjusts when it adds information the model
    cannot see (compound chosen but not named; standalone building).
    """
    adj = []

    def add(field, label_ar, pct, reason_ar):
        if pct:
            adj.append(dict(field=field, label_ar=label_ar,
                            pct=round(100 * pct, 1), reason_ar=reason_ar))

    if body.location_type == "Compound" and body.compound == "Other":
        add("location_type", "داخل كمبوند (غير مسمّى)", 0.04,
            "علاوة خدمات وأمن الكمبوند؛ لو اخترت اسم الكمبوند النموذج "
            "يحسبها بنفسه ولا نضيفها مرتين.")
    elif body.location_type == "Standalone":
        add("location_type", "مبنى مستقل خارج كمبوند", -0.02,
            "بدون خدمات/أمن كمبوند عادة.")
    # District / New City: already priced via city+district features.

    for field, pct, label in BOOL_PCT:
        if getattr(body, field, False):
            add(field, label, pct, "علاوة تميّز معلنة (افتراض تقييمي، "
                                   "غير موجودة كحقل في بيانات التدريب).")

    if body.view in VIEW_PCT:
        pct, label = VIEW_PCT[body.view]
        add("view", label, pct, "علاوة/خصم الفيو (افتراض تقييمي معلن).")

    # --- Orientation (bahari/qibli): Egypt-specific ventilation premium.
    # Hedonic literature: orientation ~1% in Guangzhou, 5-10% micro-location
    # guides; Egypt bahari (north) breeze justifies a conservative +3%.
    ORIENT = {"Bahari": (0.03, "بحري"), "Bahari-East": (0.025, "بحري شرقي"),
              "East": (0.01, "شرقي"), "West": (-0.015, "غربي (شمس عصر)"),
              "Qibli": (-0.025, "قبلي (حرارة أعلى)"),
              "Qibli-West": (-0.035, "قبلي غربي")}
    if getattr(body, "orientation", "Unknown") in ORIENT:
        pct, label = ORIENT[body.orientation]
        add("orientation", f"اتجاه {label}", pct,
            "البحري تهوية أفضل في مصر؛ افتراض معلن بأدلة هيدونية عامة.")

    # --- Balcony / terrace
    balc = getattr(body, "balcony_count", 0) or 0
    if balc >= 2:
        add("balcony", f"{balc} بلكونة", 0.025, "مساحة خارجية قابلة للاستخدام.")
    elif balc == 1:
        add("balcony", "بلكونة", 0.015, "مساحة خارجية قابلة للاستخدام.")
    if (getattr(body, "balcony_area", 0) or 0) >= 10:
        add("balcony_area", "بلكونة/تراس واسع 10م²+", 0.01, "تراس فعلي لا مجرد منشر.")

    # --- Floor sweet spot (Egypt rule + hedonic evidence): 2-4 priciest,
    # ground and last floor discounted; no-elevator high floors heavily.
    stacked = body.ptype in ("Apartment", "Penthouse", "Duplex", "Studio",
                             "Hotel Apartment", "iVilla")
    if body.floor is not None and stacked:
        last = (body.total_floors is not None
                and body.floor >= body.total_floors and body.total_floors > 1)
        if body.floor == 0 and not body.private_garden:
            add("floor", "دور أرضي بدون حديقة", -0.03,
                "خصوصية/أمان/إضاءة أقل؛ الأرضي بحديقة يُعوَّض بعلاوة الحديقة.")
        elif 2 <= body.floor <= 4 and not last:
            add("floor", f"دور {body.floor} (الأمثل 2–4)", 0.03,
                "الأدوار 2–4 الأغلى في مصر: لا أرضي ولا أخير ولا صعود مرهق.")
        elif body.floor == 1:
            add("floor", "دور أول", 0.01, "قريب من الأرضي لكن بخصوصية أفضل.")
        if last and body.ptype != "Penthouse" and not body.roof_terrace:
            add("last_floor", "الدور الأخير", -0.03,
                "حرارة سقف وتسريب محتمل؛ البنتهاوس/الروف يستثنى.")
        if body.elevator == "No" and body.floor >= 6:
            add("no_elevator", "دور عالٍ بدون أسانسير", -0.07,
                "دراسات هيدونية: خصم صعود بدون أسانسير يزيد مع الدور.")
        elif body.elevator == "No" and body.floor >= 4:
            add("no_elevator", "دور 4+ بدون أسانسير", -0.04, "عبء صعود يومي.")
        elif body.elevator == "Yes" and body.floor >= 5:
            add("elevator", "أسانسير + دور مرتفع", 0.01,
                "الأسانسير يقلب خصم الارتفاع لعلاوة فيو/هدوء.")
        if body.floor >= 6 and body.view not in ("Unknown", "Internal"):
            add("floor_view", "ارتفاع بفيو مفتوح", 0.02, "ارتفاع + فيو.")

    # --- Building age / maintenance / legal
    age = getattr(body, "building_age_years", None)
    if age is not None and age > 5:
        add("building_age", f"عمر المبنى {age:g} سنة",
            -min(0.06, (age - 5) * 0.003),
            "ميتا-تحليل هيدوني: ~-0.24%/سنة عمر؛ طبّقنا بعد 5 سنوات فقط "
            "لأن النموذج يرى حالة الإنشاء أصلاً.")
    MAINT = {"Excellent": (0.02, "صيانة ممتازة"), "Poor": (-0.04, "صيانة ضعيفة")}
    if getattr(body, "maintenance", "Unknown") in MAINT:
        pct, label = MAINT[body.maintenance]
        add("maintenance", label, pct, "حالة المبنى والخدمات المشتركة.")
    LEGAL = {"Registered": (0.02, "مسجل شهر عقاري"),
             "ContractOnly": (-0.03, "عقد ابتدائي فقط"),
             "Dispute": (-0.10, "نزاع/مشكلة قانونية")}
    if getattr(body, "legal_status", "Unknown") in LEGAL:
        pct, label = LEGAL[body.legal_status]
        add("legal_status", label, pct, "الأمان القانوني يُسعَّر في مصر بقوة.")

    # --- Micro-location: services, transport, noise, street
    if body.proximity_services == "Excellent":
        add("services", "قرب ممتاز من الخدمات", 0.03, "مدارس/تجاري/طبي قريب.")
    elif body.proximity_services == "Far":
        add("services", "بعيد عن الخدمات", -0.02, "تكلفة وقت وتنقل.")
    if body.proximity_transport == "Near":
        add("transport", "قرب محور/مترو/مواصلات", 0.02,
            "أدلة هيدونية: قرب النقل يرفع القيمة ما لم يصاحبه ضوضاء.")
    elif body.proximity_transport == "Far":
        add("transport", "بعيد عن المواصلات", -0.02, "اعتماد كامل على السيارة.")
    NOISE = {"Quiet": (0.01, "منطقة هادئة"), "Moderate": (-0.02, "ضوضاء متوسطة"),
             "High": (-0.05, "ضوضاء عالية (طريق/سكة)")}
    if getattr(body, "noise_level", "Unknown") in NOISE:
        pct, label = NOISE[body.noise_level]
        add("noise", label, pct, "الضوضاء خصم هيدوني مثبت (~-0.5%/ديسيبل).")
    sw = getattr(body, "street_width_m", None)
    if sw is not None:
        if sw >= 30:
            add("street_width", f"شارع واسع {sw:g}م", 0.02, "واجهة وتهوية ومواقف أسهل.")
        elif sw < 8:
            add("street_width", f"شارع ضيق {sw:g}م", -0.02, "ازدحام ومواقف صعبة.")

    # --- Amenities / parking / storage / land share
    AMEN = {"Premium": (0.04, "خدمات كمبوند مميزة (كلوب/بول/أمن)"),
            "Basic": (-0.02, "خدمات أساسية فقط")}
    if getattr(body, "amenities", "Unknown") in AMEN:
        pct, label = AMEN[body.amenities]
        add("amenities", label, pct, "علاوة مرافق 4–11% في الأدلة العالمية؛ أخذنا الحد الأدنى.")
    park = getattr(body, "parking_spaces", 0) or 0
    if park:
        add("parking", f"{park} مكان جراج/باركينج", min(0.045, park * 0.015),
            "الجراج الخاص علاوة مثبتة خاصة في المدن المزدحمة.")
    if getattr(body, "storage", False):
        add("storage", "مخزن خاص", 0.01, "مساحة تخزين إضافية.")
    if getattr(body, "land_share", "Unknown") == "High":
        add("land_share", "حصة أرض كبيرة", 0.02, "قيمة إعادة تطوير/أمان ملكية.")

    # --- Coast: row from sea is THE coastal variable (can double price).
    row = getattr(body, "sea_row", None)
    if row is not None and body.view != "Beachfront":
        ROW = {1: (0.15, "صف أول من البحر"), 2: (0.08, "صف ثانٍ من البحر"),
               3: (0.04, "صف ثالث من البحر"), 4: (0.0, "صف رابع")}
        if row in ROW:
            pct, label = ROW[row]
            add("sea_row", label, pct,
                "الصف من البحر أكبر عامل منفرد في الساحل؛ لا نضيفه فوق "
                "بيتش فرونت حتى لا نضاعف.")
        elif row >= 5:
            add("sea_row", f"صف {row} من البحر (خلفي)", -0.03,
                "الصفوف الخلفية أرخص بوضوح في نفس المشروع.")
    elif row is None and (getattr(body, "distance_sea_m", None) is not None) \
            and body.view not in ("Beachfront", "Sea"):
        d = body.distance_sea_m
        if d <= 100:
            add("distance_sea", "على بعد ≤100م من البحر", 0.08, "قرب مباشر من الشاطئ.")
        elif d <= 300:
            add("distance_sea", "على بعد ≤300م من البحر", 0.04, "مشي للشاطئ.")
        elif d >= 1500 and body.city in ("North Coast", "Red Sea", "Ain Sokhna"):
            add("distance_sea", "بعيد عن البحر 1.5كم+", -0.03, "يفقد ميزة الساحل.")

    UTIL = {"Full": (0.01, "مرافق كاملة (غاز/كهرباء/مياه/نت)"),
            "Partial": (-0.02, "مرافق جزئية"),
            "None": (-0.05, "بدون مرافق أساسية")}
    if getattr(body, "utilities", "Unknown") in UTIL:
        pct, label = UTIL[body.utilities]
        add("utilities", label, pct, "جاهزية السكن الفعلي.")
    FAC = {"Premium": (0.02, "واجهة مميزة"), "Poor": (-0.03, "واجهة ضعيفة/مهملة")}
    if getattr(body, "facade", "Unknown") in FAC:
        pct, label = FAC[body.facade]
        add("facade", label, pct, "الانطباع وإعادة البيع.")
    LAY = {"Excellent": (0.02, "توزيع داخلي ممتاز بلا هدر"),
           "Wasteful": (-0.03, "توزيع مهدر للمساحة")}
    if getattr(body, "layout_efficiency", "Unknown") in LAY:
        pct, label = LAY[body.layout_efficiency]
        add("layout", label, pct, "نفس المساحة بقيمة استخدام مختلفة.")
    ch = getattr(body, "ceiling_height_m", None)
    if ch is not None and ch >= 3.2:
        add("ceiling", f"ارتفاع سقف {ch:g}م", 0.01, "إحساس اتساع وتهوية.")
    elif ch is not None and ch < 2.6:
        add("ceiling", f"ارتفاع سقف منخفض {ch:g}م", -0.02, "ضيق بصري وحراري.")

    raw = 1.0
    for a in adj:
        raw *= 1 + a["pct"] / 100.0
    mult = min(MULT_MAX, max(MULT_MIN, raw))
    return mult, adj, round(raw, 4)


def extra_area_value(body, base_ppm):
    """Garden / excess-land value in EGP (separate from built area)."""
    extras = []
    garden = max(0.0, body.garden_area or 0.0)
    if garden:
        val = garden * base_ppm * GARDEN_PPM_SHARE
        extras.append(dict(field="garden_area",
                           label_ar=f"حديقة إضافية {garden:g} م²",
                           value_egp=round(val),
                           reason_ar="متر الحديقة الإضافية (خارج المساحة "
                                     "المبنية) بـ25% من سعر متر المبنى."))
    land = max(0.0, (body.land_area or 0.0) - body.area)
    if land:
        val = land * base_ppm * LAND_PPM_SHARE
        extras.append(dict(field="land_area",
                           label_ar=f"أرض زائدة عن المبنى {land:g} م²",
                           value_egp=round(val),
                           reason_ar="متر الأرض الزائد عن مساحة المبنى "
                                     "بـ35% من سعر متر المبنى (مهم للفيلات)."))
    return sum(e["value_egp"] for e in extras), extras


def segment_and_warnings(body, value, pool, tier):
    """Luxury/sparse-data honesty: segment, interval widening, warnings."""
    city_type = [r for r in pool
                 if r["city"] == body.city and r["ptype"] == body.ptype]
    luxury_pool = [r for r in pool if r["price_cash"] >= 20_000_000]
    is_luxury = (value >= 20_000_000
                 or body.ptype in ("Villa", "Penthouse")
                 and body.city in ("North Coast", "New Capital"))
    is_ultra = value >= 50_000_000
    segment = ("ultra-luxury" if is_ultra else
               "luxury" if is_luxury else "standard")
    segment_ar = {"ultra-luxury": "فاخر جداً (50 مليون+)",
                  "luxury": "فاخر (20 مليون+ أو فيلا ساحل/عاصمة)",
                  "standard": "سكني معتاد"}[segment]
    warnings = []
    widen_extra = 1.0
    if is_luxury:
        widen_extra *= 1.12
        warnings.append(
            "شريحة فاخرة: بياناتها في المصدر قليلة ومتقلبة، فوسّعنا "
            "نطاق الثقة عمداً بدل ادعاء دقة غير موجودة.")
    if is_ultra:
        widen_extra *= 1.08
        warnings.append(
            "فوق 50 مليون جنيه: صفقات/إعلانات مشابهة نادرة "
            f"(في عينة المقارنة {len(luxury_pool)} إعلاناً فوق 20 مليون)، "
            "والسعر النهائي يتأثر جداً بالصف/الفيو/اسم المشروع.")
    if len(city_type) < 15:
        warnings.append(
            f"مقارنات نفس المدينة والنوع قليلة ({len(city_type)} إعلاناً "
            "في المصدر كله)، فالثقة أقل والنطاق أوسع.")
    if body.city in ("North Coast", "New Capital"):
        warnings.append(
            "الساحل الشمالي/العاصمة الإدارية: الأسعار تتحرك بسرعة مع "
            "إطلاقات المطورين وسعر الصرف؛ راجع تاريخ الإعلانات المقارنة.")
    if tier.startswith("all Egypt"):
        warnings.append("لا توجد مقارنات كافية من نفس المدينة، "
                        "فوسّعنا العينة لمصر كلها.")
    coverage = dict(city_type_n=len(city_type),
                    luxury_pool_n=len(luxury_pool),
                    pool_max_price_egp=round(max(
                        (r["price"] for r in pool), default=0)))
    return segment, segment_ar, widen_extra, warnings, coverage
