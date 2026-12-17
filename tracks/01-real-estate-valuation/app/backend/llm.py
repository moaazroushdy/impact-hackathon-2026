"""Open-source LLM layer for QIMA قيمة.

Turns a natural Arabic property description ("شقة 150 متر في التجمع
الخامس، دور تالت بحري، فيو حديقة، ناصية، سوبر لوكس…") into the SAME
structured parameters the valuation engine already consumes, so the
LLM never invents a price: it only *understands* the description.
Pricing stays with the ensemble model + OR-Tools comparables +
labelled premium layer in main.predict().

Modes (first match wins):
1. Sandbox / any OpenAI-compatible endpoint, configured ONLY via
   environment variables (never committed):
     QIMA_LLM_BASE_URL   e.g. https://<sandbox-host>/v1
     QIMA_LLM_MODEL      e.g. Qwen3.8-27B (Sandbox catalogue name)
     QIMA_LLM_API_KEY    token issued by the Sandbox (optional for
                         keyless local endpoints such as Ollama)
   Aliases LLM_BASE_URL / LLM_MODEL / LLM_API_KEY are also honoured.
2. Local rule-based Arabic parser (no key, no internet): regex +
   Egyptian-dialect lexicon. Always available, so the feature works
   offline and in the no-key demo.

Every extracted field carries a confidence and the evidence phrase;
required-but-missing fields come back as Arabic follow-up questions
instead of silent defaults. LLM output is validated against the same
enums/ranges as PredictIn before it can reach the pricing engine.
"""
import json
import os
import re
import urllib.error
import urllib.request

# ---------------------------------------------------------------- config

def llm_config():
    base = (os.environ.get("QIMA_LLM_BASE_URL")
            or os.environ.get("LLM_BASE_URL") or "").rstrip("/")
    model = (os.environ.get("QIMA_LLM_MODEL")
             or os.environ.get("LLM_MODEL") or "")
    key = (os.environ.get("QIMA_LLM_API_KEY")
           or os.environ.get("LLM_API_KEY") or "")
    # A bare key with no base URL keeps the historical OpenAI default.
    if key and not base:
        base = "https://api.openai.com/v1"
    if base and not model:
        model = "Qwen3.8-27B"  # Sandbox catalogue default
    return dict(base_url=base, model=model, api_key=key,
                enabled=bool(base and model))


def llm_status():
    cfg = llm_config()
    return dict(
        mode=("sandbox-llm" if cfg["enabled"] else "local-rules-fallback"),
        base_url=cfg["base_url"] or None,
        model=cfg["model"] or None,
        api_key_set=bool(cfg["api_key"]),
        note_ar=("الـLLM بيحوّل الوصف العربي لبارامترات منظمة وبيشرح "
                 "النتيجة؛ التسعير نفسه من النموذج والمقارنات، مش من الـLLM. "
                 "من غير إعدادات Sandbox بيشتغل محلل عربي محلي من غير مفتاح."))


# ------------------------------------------------------- canonical values

CITY_AR = {
    "القاهرة الجديدة": "New Cairo", "التجمع": "New Cairo",
    "التجمع الخامس": "New Cairo", "التجمع الأول": "New Cairo",
    "التجمع التالت": "New Cairo", "التجمع الثالث": "New Cairo",
    "العاصمة الإدارية": "New Capital", "العاصمة": "New Capital",
    "الشيخ زايد": "Sheikh Zayed", "زايد": "Sheikh Zayed",
    "6 أكتوبر": "6th of October", "اكتوبر": "6th of October",
    "أكتوبر": "6th of October", "الساحل الشمالي": "North Coast",
    "الساحل": "North Coast", "العلمين": "North Coast",
    "العين السخنة": "Ain Sokhna", "السخنة": "Ain Sokhna",
    "البحر الأحمر": "Red Sea", "الغردقة": "Red Sea",
    "الجونة": "Red Sea", "الإسكندرية": "Alexandria",
    "اسكندرية": "Alexandria", "المنصورة": "Mansoura",
    "مدينة نصر": "Nasr City", "مصر الجديدة": "Heliopolis",
    "المعادي": "Maadi", "الزمالك": "Zamalek",
    "العاصمة الجديدة": "New Capital",
}
DISTRICT_AR = {
    "التجمع الخامس": "Fifth Settlement", "التجمع الأول": "First Settlement",
    "التجمع التالت": "Third Settlement",
    "التجمع الثالث": "Third Settlement",
}
TYPE_AR = {
    "شقة": "Apartment", "فيلا": "Villa", "توين هاوس": "Twin House",
    "تاون هاوس": "Townhouse", "شاليه": "Chalet", "بنتهاوس": "Penthouse",
    "دوبلكس": "Duplex", "استوديو": "Studio", "ستوديو": "Studio",
    "آي فيلا": "iVilla", "شقة فندقية": "Hotel Apartment",
    "محل": "Commercial", "تجاري": "Commercial", "عيادة": "Medical",
    "طبي": "Medical",
}
FINISH_AR = {
    "سوبر لوكس": "Fully Finished", "تشطيب كامل": "Fully Finished",
    "متشطبة": "Fully Finished", "متشطب": "Fully Finished",
    "نص تشطيب": "Semi Finished", "نصف تشطيب": "Semi Finished",
    "طوب أحمر": "Core & Shell", "على الطوب": "Core & Shell",
    "بدون تشطيب": "Core & Shell", "ألترا لوكس": "Fully Finished",
    "الترا لوكس": "Fully Finished",
}
VIEW_AR = {
    "صف أول بحر": "Beachfront", "صف اول بحر": "Beachfront",
    "على البحر": "Sea", "فيو بحر": "Sea", "بحر": "Sea",
    "لاجون": "Lagoon", "بحيرة": "Lake", "جولف": "Golf",
    "فيو حديقة": "Garden", "على حديقة": "Garden", "بارك": "Park",
    "لاندسكيب": "Landscape", "فيو مفتوح": "Landscape",
}
ORIENTATION_AR = {
    "بحري شرقي": "Bahari-East", "بحري": "Bahari", "قبلي غربي": "Qibli-West",
    "قبلي": "Qibli", "شرقي": "East", "غربي": "West",
}
FLOOR_WORDS = {"أرضي": 0, "ارضي": 0, "الأول": 1, "الاول": 1, "أول": 1,
               "الثاني": 2, "التاني": 2, "تاني": 2, "الثالث": 3,
               "التالت": 3, "تالت": 3, "الرابع": 4, "رابع": 4,
               "الخامس": 5, "خامس": 5, "السادس": 6, "سادس": 6,
               "السابع": 7, "سابع": 7, "الثامن": 8, "تامن": 8,
               "التاسع": 9, "تاسع": 9, "العاشر": 10, "عاشر": 10}
NUM_WORDS = {"واحد": 1, "واحدة": 1, "اتنين": 2, "اثنين": 2, "تلاتة": 3,
             "ثلاثة": 3, "أربعة": 4, "اربعة": 4, "خمسة": 5, "ستة": 6,
             "سبعة": 7, "تمانية": 8, "ثمانية": 8, "تسعة": 9, "عشرة": 10}

REQUIRED = ["city", "area"]
FIELD_AR = {
    "city": "المدينة", "ptype": "نوع العقار", "area": "المساحة بالمتر",
    "bed": "عدد الغرف", "bath": "عدد الحمّامات", "finish": "التشطيب",
    "completion": "جاهز أم تحت الإنشاء", "district": "الحي",
    "compound": "اسم الكمبوند", "view": "الفيو", "floor": "الدور",
    "orientation": "الاتجاه بحري/قبلي", "corner": "ناصية؟",
    "legal_status": "الوضع القانوني", "installment_years": "سنوات التقسيط",
}
QUESTIONS_AR = {
    "city": "العقار في أي مدينة؟ (التجمع، العاصمة، زايد، أكتوبر، الساحل…)",
    "area": "مساحة العقار كام متر؟",
    "compound": "اسم الكمبوند إيه؟ دي أهم معلومة لتضييق نطاق السعر.",
    "district": "في أي حي بالظبط؟",
    "floor": "الدور الكام؟ وفيه أسانسير؟",
    "view": "الفيو على إيه؟ (بحر، حديقة، لاندسكيب، شارع…)",
    "orientation": "الاتجاه بحري ولا قبلي؟",
    "finish": "التشطيب إيه؟ (سوبر لوكس، نص تشطيب، طوب أحمر…)",
    "legal_status": "مسجل شهر عقاري ولا عقد ابتدائي؟",
}

# Valid enum values the pricing engine understands (mirror of main.py).
ENUMS = {
    "ptype": {"Apartment", "Villa", "Twin House", "Townhouse", "Chalet",
              "Penthouse", "Duplex", "Studio", "iVilla",
              "Hotel Apartment", "Commercial", "Medical"},
    "finish": {"Fully Finished", "Semi Finished", "Core & Shell",
               "Not Finished", "Unknown"},
    "completion": {"Ready", "Under Construction", "Unknown"},
    "view": {"Beachfront", "Sea", "Lagoon", "Lake", "Golf", "Park",
             "Garden", "Landscape", "Street", "Internal", "Unknown"},
    "orientation": {"Bahari", "Bahari-East", "East", "West", "Qibli",
                    "Qibli-West", "Unknown"},
    "location_type": {"Compound", "District", "New City", "Standalone",
                      "Unknown"},
    "elevator": {"Yes", "No", "Unknown"},
    "legal_status": {"Registered", "ContractOnly", "Dispute", "Unknown"},
    "maintenance": {"Excellent", "Good", "Poor", "Unknown"},
    "furnished": {"Yes", "No", "Unknown"},
    "seller": {"Developer", "Resale", "Agent", "Unknown"},
}
RANGES = {"area": (20, 10000), "bed": (0, 30), "bath": (0, 30),
          "floor": (-2, 80), "balcony_count": (0, 10),
          "garden_area": (0, 10000), "land_area": (0, 20000),
          "installment_years": (0, 20), "down_payment_pct": (0, 100),
          "sea_row": (1, 30), "parking_spaces": (0, 10)}
BOOLS = {"corner", "distinctive", "private_pool", "private_garden",
         "roof_terrace", "basement", "maid_room", "driver_room",
         "main_road", "storage"}


def _num(text):
    """First number in text, Arabic-Indic digits normalised."""
    text = text.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))
    m = re.search(r"\d+(?:[.,]\d+)?", text)
    return float(m.group().replace(",", ".")) if m else None


def _find(text, mapping):
    for ar in sorted(mapping, key=len, reverse=True):
        if ar in text:
            return mapping[ar], ar
    return None, None


# --------------------------------------------------- local Arabic parser

def parse_rules(text):
    """Deterministic Egyptian-Arabic parser. Returns (params, evidence)."""
    t = " " + text.strip() + " "
    p, ev = {}, {}

    def put(field, value, phrase, conf=0.9):
        if value is not None and field not in p:
            p[field] = value
            ev[field] = dict(confidence=conf, evidence_ar=phrase)

    city, phrase = _find(t, CITY_AR)
    put("city", city, phrase)
    district, phrase = _find(t, DISTRICT_AR)
    put("district", district, phrase)
    ptype, phrase = _find(t, TYPE_AR)
    put("ptype", ptype, phrase, 0.85)
    finish, phrase = _find(t, FINISH_AR)
    put("finish", finish, phrase)
    # «بحري» (orientation) contains «بحر» (sea view): search the view
    # lexicon on text with orientation words masked out.
    t_view = t.replace("بحري", " ").replace("قبلي", " ")
    view, phrase = _find(t_view, VIEW_AR)
    put("view", view, phrase, 0.8)
    orient, phrase = _find(t, ORIENTATION_AR)
    # «بحري» inside «فيو بحر» must not double-count as orientation.
    if orient and not (phrase == "بحري" and view == "Sea"):
        put("orientation", orient, phrase, 0.85)

    m = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:متر|م²|م2)", t)
    if m:
        put("area", float(m.group(1).replace(",", ".")), m.group(0), 0.95)
    for field, unit in (("bed", r"غرف|اوض|أوض|غرفة|اوضة|أوضة"),
                        ("bath", r"حمّام|حمام|حمامات")):
        m = re.search(r"(\d+)\s*(?:" + unit + r")", t)
        if m:
            put(field, float(m.group(1)), m.group(0), 0.95)
        else:
            for word, n in NUM_WORDS.items():
                if re.search(word + r"\s*(?:" + unit + r")", t):
                    put(field, float(n), word, 0.8)
                    break
    m = re.search(r"(?:الدور|دور)\s+(\d+)", t)
    if m:
        put("floor", int(m.group(1)), m.group(0), 0.95)
    else:
        for word, n in FLOOR_WORDS.items():
            if re.search(r"(?:الدور|دور)\s+" + word, t) or (
                    n == 0 and "أرضي" in t):
                put("floor", n, word, 0.85)
                break
    if "أخير" in t or "اخير" in t:
        put("distinctive", False, "دور أخير", 0.5)
        ev["floor_note_ar"] = dict(confidence=0.6,
                                   evidence_ar="دور أخير — أدخل رقم الدور وإجمالي الأدوار")
    m = re.search(r"(\d+)\s*بلكون", t)
    if m:
        put("balcony_count", int(m.group(1)), m.group(0), 0.9)
    elif "بلكونة" in t or "بلكونه" in t:
        put("balcony_count", 1, "بلكونة", 0.75)
    m = re.search(r"حديقة\s*(\d+)\s*متر", t)
    if m:
        put("garden_area", float(m.group(1)), m.group(0), 0.9)
    m = re.search(r"تقسيط\s*(?:على\s*)?(\d+)\s*(?:سنة|سنين|سنوات)", t)
    if m:
        put("installment_years", float(m.group(1)), m.group(0), 0.9)
    m = re.search(r"مقدم\s*(\d+)\s*%", t)
    if m:
        put("down_payment_pct", float(m.group(1)), m.group(0), 0.9)
    m = re.search(r"صف\s*(?:أول|اول|1|١)", t)
    if m and ("بحر" in t or "ساحل" in t):
        put("sea_row", 1, m.group(0), 0.85)
        put("view", "Beachfront", m.group(0), 0.85)

    bool_phrases = {
        "corner": ["ناصية", "كورنر"], "private_pool": ["بول خاص",
                    "حمام سباحة خاص", "حمّام سباحة خاص", "بيسين خاص"],
        "private_garden": ["حديقة خاصة"], "roof_terrace": ["روف", "تراس"],
        "basement": ["بدروم"], "maid_room": ["غرفة مربية", "اوضة مربية"],
        "driver_room": ["غرفة سائق", "اوضة سواق"],
        "main_road": ["طريق رئيسي", "شارع رئيسي"],
        "storage": ["مخزن"], "distinctive": ["مميز", "مميزة"],
    }
    for field, phrases in bool_phrases.items():
        for phrase in phrases:
            if phrase in t:
                put(field, True, phrase, 0.85)
                break
    if "كمبوند" in t:
        put("location_type", "Compound", "كمبوند", 0.8)
    if "جاهز" in t or "استلام فوري" in t or "ساكن" in t:
        put("completion", "Ready", "جاهز/استلام فوري", 0.8)
    if "تحت الإنشاء" in t or "تحت الانشاء" in t or "استلام بعد" in t:
        put("completion", "Under Construction", "تحت الإنشاء", 0.85)
    if "مفروش" in t:
        put("furnished", "Yes", "مفروش", 0.9)
    if "أسانسير" in t or "اسانسير" in t or "مصعد" in t:
        put("elevator", "Yes", "أسانسير", 0.85)
    if "من غير أسانسير" in t or "بدون أسانسير" in t:
        put("elevator", "No", "بدون أسانسير", 0.9)
    if "شهر عقاري" in t or "مسجل" in t:
        put("legal_status", "Registered", "مسجل شهر عقاري", 0.85)
    if "عقد ابتدائي" in t:
        put("legal_status", "ContractOnly", "عقد ابتدائي", 0.9)
    if "ريسيل" in t or "إعادة بيع" in t:
        put("seller", "Resale", "ريسيل", 0.85)
    if "من المطور" in t or "من المطوّر" in t:
        put("seller", "Developer", "من المطور", 0.85)
    return p, ev


# ------------------------------------------------------------- LLM client

LLM_SYSTEM = """أنت محلل وصف عقاري مصري داخل نظام قيمة QIMA.
حوّل وصف المستخدم العربي إلى JSON فقط، بدون أي شرح، بالمفاتيح التالية
(احذف أي مفتاح غير مذكور في الوصف، ولا تخترع قيمًا):
city (English city name), district, compound, developer,
ptype (Apartment|Villa|Twin House|Townhouse|Chalet|Penthouse|Duplex|Studio|iVilla|Hotel Apartment|Commercial|Medical),
area (m2 number), bed, bath,
finish (Fully Finished|Semi Finished|Core & Shell),
completion (Ready|Under Construction),
view (Beachfront|Sea|Lagoon|Lake|Golf|Park|Garden|Landscape|Street|Internal),
orientation (Bahari|Bahari-East|East|West|Qibli|Qibli-West),
floor (int, 0=ground), balcony_count, garden_area, land_area,
corner, private_pool, private_garden, roof_terrace, basement,
maid_room, driver_room, main_road, storage (booleans),
location_type (Compound|District|New City|Standalone),
elevator (Yes|No), legal_status (Registered|ContractOnly|Dispute),
furnished (Yes|No), seller (Developer|Resale|Agent),
installment_years, down_payment_pct, sea_row, parking_spaces.
أعد أيضًا "_confidence": كائن من 0 إلى 1 لكل مفتاح استخرجته."""


def _chat(messages, max_tokens=700):
    cfg = llm_config()
    if not cfg["enabled"]:
        raise RuntimeError("LLM not configured")
    body = json.dumps(dict(model=cfg["model"], messages=messages,
                           temperature=0, max_tokens=max_tokens)).encode()
    req = urllib.request.Request(
        cfg["base_url"] + "/chat/completions", data=body,
        headers={"Content-Type": "application/json",
                 **({"Authorization": "Bearer " + cfg["api_key"]}
                    if cfg["api_key"] else {})})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode())
    return data["choices"][0]["message"]["content"]


def parse_llm(text):
    raw = _chat([{"role": "system", "content": LLM_SYSTEM},
                 {"role": "user", "content": text}])
    m = re.search(r"\{.*\}", raw, re.S)
    if not m:
        raise ValueError("LLM returned no JSON")
    data = json.loads(m.group(0))
    conf = data.pop("_confidence", {}) or {}
    params, evidence = {}, {}
    for field, value in data.items():
        params[field] = value
        evidence[field] = dict(
            confidence=float(conf.get(field, 0.75)),
            evidence_ar="استخراج LLM من الوصف")
    return params, evidence


def validate(params):
    """Drop anything the pricing engine cannot safely consume."""
    clean, dropped = {}, []
    for field, value in params.items():
        if field in ENUMS:
            if value in ENUMS[field]:
                clean[field] = value
            else:
                dropped.append(field)
        elif field in RANGES:
            try:
                v = float(value)
            except (TypeError, ValueError):
                dropped.append(field)
                continue
            lo, hi = RANGES[field]
            if lo <= v <= hi:
                clean[field] = int(v) if field in (
                    "floor", "balcony_count", "sea_row",
                    "parking_spaces") else v
            else:
                dropped.append(field)
        elif field in BOOLS:
            clean[field] = bool(value)
        elif field in ("city", "district", "compound", "developer",
                       "delivery"):
            if isinstance(value, str) and value.strip():
                clean[field] = value.strip()[:80]
        # unknown keys are ignored, never forwarded
    return clean, dropped


def describe(text):
    """Description -> validated params + confidence + missing questions.

    LLM first when configured; the local parser always runs too and
    cross-checks explicit numbers (area/rooms/floor) so a hallucinated
    digit cannot silently price the wrong home.
    """
    rule_params, rule_ev = parse_rules(text)
    source, params, evidence, llm_error = "local-rules", rule_params, rule_ev, None
    if llm_config()["enabled"]:
        try:
            llm_params, llm_ev = parse_llm(text)
            merged = dict(llm_params)
            merged_ev = dict(llm_ev)
            for field in ("area", "bed", "bath", "floor",
                          "installment_years"):
                if field in rule_params:      # explicit digits win
                    merged[field] = rule_params[field]
                    merged_ev[field] = rule_ev[field]
            for field, value in rule_params.items():
                merged.setdefault(field, value)
                merged_ev.setdefault(field, rule_ev[field])
            params, evidence, source = merged, merged_ev, "sandbox-llm+rules"
        except Exception as exc:  # Sandbox down -> never block valuation
            llm_error = str(exc)[:200]
    params, dropped = validate(params)
    evidence = {k: v for k, v in evidence.items() if k in params}
    missing = [f for f in REQUIRED if f not in params]
    ask = [f for f in ("compound", "district", "floor", "view",
                       "orientation", "finish", "legal_status")
           if f not in params]
    return dict(
        source=source, llm_error=llm_error, params=params,
        confidence={k: round(v["confidence"], 2)
                    for k, v in evidence.items()},
        evidence_ar={k: v["evidence_ar"] for k, v in evidence.items()},
        missing_required=missing,
        questions_ar=[QUESTIONS_AR[f] for f in missing + ask
                      if f in QUESTIONS_AR][:5],
        dropped_invalid=dropped,
        ready_to_value=not missing)


def explain_ar(valuation, parsed):
    """Arabic explanation: LLM when configured, honest template otherwise.

    Numbers come only from the valuation dict; the LLM is instructed
    to restate, never recompute.
    """
    steps = valuation["explanation"]["steps_ar"]
    template = (
        f"القيمة الاسترشادية دلوقتي {valuation['value_egp']:,} جنيه "
        f"({valuation['ppm_cash']:,} جنيه للمتر)، والنطاق المحتمل بين "
        f"{valuation['interval_80_egp'][0]:,} و"
        f"{valuation['interval_80_egp'][1]:,} جنيه بثقة "
        f"{valuation['confidence_grade']}. " + " ".join(steps[:3]))
    if not llm_config()["enabled"]:
        return dict(text_ar=template, source="template")
    try:
        facts = json.dumps(dict(
            value_egp=valuation["value_egp"], ppm=valuation["ppm_cash"],
            interval=valuation["interval_80_egp"],
            grade=valuation["confidence_grade"],
            formula=valuation["explanation"]["formula_ar"],
            warnings=valuation.get("warnings_ar", []),
            missing=[m["label_ar"] for m in
                     valuation["input_quality"]["missing"][:4]]),
            ensure_ascii=False)
        text = _chat([
            {"role": "system", "content":
             "اشرح نتيجة تقييم عقاري بالمصري البسيط في 4-6 جمل. "
             "استخدم الأرقام المعطاة حرفيًا ولا تحسب أرقامًا جديدة. "
             "اذكر أن التقييم استرشادي على أسعار عرض، وأهم معلومة "
             "ناقصة لو وُجدت."},
            {"role": "user", "content": facts}], max_tokens=450)
        return dict(text_ar=text.strip(), source="sandbox-llm")
    except Exception as exc:
        return dict(text_ar=template, source="template",
                    llm_error=str(exc)[:200])
