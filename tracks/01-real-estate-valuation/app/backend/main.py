"""QIMA قيمة — full-stack real-estate valuation API (FastAPI).

Endpoints: GET /health, POST /predict, GET /comparables, POST /optimize,
GET /stats, GET /meta. Frontend (Arabic RTL) served at /.
Model: LightGBM tuned by Optuna; comparables + portfolio chosen by
Google OR-Tools CP-SAT; explanations via SHAP. Data: 850 usable real
asking listings (CC-BY-4.0) — indicative valuation, asking != sale.
"""
import csv
import math
import pathlib
import pickle
import statistics
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .data import (ANCHORS, CAT_FEATURES, comp_pool, feature_frame,
                   load_listings, public_comp, subject_row)
from .optimizer import optimal_comparables, optimal_portfolio
from .forecast import DRIVERS, SOURCES, forecast as run_forecast
from .simulation import monte_carlo
from .payment import payment_breakdown
from .premium import (LOCATION_TYPES, VIEWS, extra_area_value,
                      premium_adjustments, segment_and_warnings)
from .llm import describe as llm_describe, explain_ar, llm_status

APP = pathlib.Path(__file__).resolve().parents[1]
STATE = {}


def _load_state():
    rows, dropped = load_listings()
    with open(APP / "artifacts" / "model.pkl", "rb") as fh:
        bundle = pickle.load(fh)
    STATE.update(rows=rows, dropped=dropped, **bundle)
    # fair value for every real listing (portfolio optimizer input)
    from .train import predict_ensemble, _prep
    X = _prep(rows, bundle["te_maps"], bundle["categories"])
    fair, _ = predict_ensemble(bundle["models"], bundle["weights"], X)
    for r, f in zip(rows, fair):
        r["fair_ppm"] = float(math.exp(f))


@asynccontextmanager
async def lifespan(_app):
    _load_state()
    yield


app = FastAPI(title="QIMA قيمة — Real Estate Valuation",
              description="Indicative valuation on real Egypt asking listings. "
                          "LightGBM + Optuna + OR-Tools CP-SAT + SHAP.",
              version="1.0.0", lifespan=lifespan)


class PredictIn(BaseModel):
    city: str = Field(examples=["New Cairo"])
    ptype: str = Field(default="Apartment", examples=["Apartment"])
    area: float = Field(gt=19, lt=10001, examples=[150])
    bed: float = Field(default=3, ge=0, le=30)
    bath: float = Field(default=2, ge=0, le=30)
    finish: str = "Fully Finished"
    completion: str = "Ready"
    district: str = "Other"
    compound: str = "Other"
    developer: str = "Other"
    furnished: str = "Unknown"
    seller: str = "Unknown"
    installment_years: float = Field(default=0, ge=0, le=20)
    down_payment_pct: float | None = Field(default=None, ge=0, le=100)
    delivery: str = ""
    lat: float | None = None
    lon: float | None = None
    # distinctive / luxury layer (labelled assumptions, see premium.py)
    location_type: str = "Unknown"   # Compound/District/New City/Standalone
    corner: bool = False
    distinctive: bool = False
    view: str = "Unknown"
    floor: int | None = Field(default=None, ge=-2, le=80)
    garden_area: float = Field(default=0, ge=0, le=10000)
    land_area: float | None = Field(default=None, ge=0, le=20000)
    private_pool: bool = False
    private_garden: bool = False
    roof_terrace: bool = False
    basement: bool = False
    maid_room: bool = False
    driver_room: bool = False
    main_road: bool = False
    # hedonic micro-variables (labelled assumptions, see premium.py)
    orientation: str = "Unknown"  # Bahari/Bahari-East/East/West/Qibli/Qibli-West
    balcony_count: int = Field(default=0, ge=0, le=10)
    balcony_area: float = Field(default=0, ge=0, le=500)
    total_floors: int | None = Field(default=None, ge=1, le=100)
    elevator: str = "Unknown"     # Yes/No/Unknown
    building_age_years: float | None = Field(default=None, ge=0, le=150)
    maintenance: str = "Unknown"  # Excellent/Good/Poor
    legal_status: str = "Unknown" # Registered/ContractOnly/Dispute
    proximity_services: str = "Unknown"   # Excellent/Good/Far
    proximity_transport: str = "Unknown"  # Near/Good/Far
    noise_level: str = "Unknown"  # Quiet/Moderate/High
    street_width_m: float | None = Field(default=None, ge=0, le=200)
    amenities: str = "Unknown"    # Premium/Standard/Basic
    parking_spaces: int = Field(default=0, ge=0, le=10)
    storage: bool = False
    land_share: str = "Unknown"   # High/Normal
    sea_row: int | None = Field(default=None, ge=1, le=30)
    distance_sea_m: float | None = Field(default=None, ge=0, le=50000)
    # installment plan detail (nominal vs cash-equivalent breakdown)
    delivery_payment_pct: float = Field(default=0, ge=0, le=60)
    maintenance_deposit_pct: float = Field(default=0, ge=0, le=30)
    installment_interest_pct: float = Field(default=0, ge=0, le=60)
    payments_per_year: int = Field(default=12, ge=1, le=12)
    # condition / services micro-variables (labelled assumptions)
    utilities: str = "Unknown"      # Full/Partial/None (gas/electric/water/net)
    facade: str = "Unknown"         # Premium/Good/Poor
    layout_efficiency: str = "Unknown"  # Excellent/Good/Wasteful
    ceiling_height_m: float | None = Field(default=None, ge=2, le=8)
    # total acquisition cost inputs (editable assumptions, not legal advice)
    brokerage_pct: float = Field(default=0, ge=0, le=10)
    registration_pct: float = Field(default=0, ge=0, le=10)
    annual_maintenance_egp: float = Field(default=0, ge=0, le=10_000_000)


class ForecastIn(BaseModel):
    value_egp: float = Field(gt=0, examples=[7092992])
    years: int = Field(default=5, ge=1, le=15)
    city: str = "New Cairo"
    inflation: float = Field(default=0.13, ge=0, le=0.6)


class SimulateIn(BaseModel):
    value_egp: float = Field(gt=0, examples=[7092992])
    years: int = Field(default=5, ge=1, le=15)
    runs: int = Field(default=2000, ge=100, le=20000)
    growth_mean: float = Field(default=0.12, ge=-0.1, le=0.5)
    volatility: float = Field(default=0.07, ge=0.0, le=0.4)
    inflation: float = Field(default=0.13, ge=0.0, le=0.6)
    inflation_sd: float = Field(default=0.03, ge=0.0, le=0.2)
    egp_shock_prob: float = Field(default=0.15, ge=0.0, le=1.0)
    egp_shock_pct: float = Field(default=0.18, ge=0.0, le=0.8)
    supply_pressure: float = Field(default=0.0, ge=0.0, le=0.2)
    notes: str = ""


class OptimizeIn(BaseModel):
    budget_egp: float = Field(gt=0, examples=[15000000])
    max_units: int = Field(default=4, ge=1, le=10)
    min_total_area: float = Field(default=0, ge=0)
    max_per_city: int = Field(default=2, ge=1, le=10)
    city: str | None = None
    ptype: str | None = None


class DescribeIn(BaseModel):
    """Natural Arabic description -> structured params -> valuation."""
    text: str = Field(min_length=3, max_length=4000, examples=[
        "شقة 150 متر في التجمع الخامس، 3 غرف و2 حمام، دور تالت بحري، "
        "فيو حديقة، ناصية، سوبر لوكس، جاهزة للسكن"])
    overrides: dict = Field(default_factory=dict,
        description="Explicit fields that win over the description")
    value_now: bool = True


def _predict_ppm(subject):
    from .train import predict_ensemble, _prep
    X = _prep([subject], STATE["te_maps"], STATE["categories"])
    log_ppm, _ = predict_ensemble(STATE["models"], STATE["weights"], X)
    return float(math.exp(log_ppm[0])), X


def _shap_top(X, n=6):
    try:
        import shap
        values = shap.TreeExplainer(STATE["models"]["lgb"]).shap_values(X)[0]
        pairs = sorted(zip(X.columns, values), key=lambda p: -abs(p[1]))[:n]
        return [dict(feature=f, shap_log=round(float(v), 3),
                     direction="raises" if v > 0 else "lowers") for f, v in pairs]
    except Exception as exc:  # explanation must never break valuation
        return [dict(feature="unavailable", shap_log=0, direction=str(exc)[:80])]


def _input_quality(body: PredictIn):
    """What the user gave us, what is missing, and why each gap matters.

    Required fields always arrive (validated); optional fields left at
    their neutral default are reported as missing so the UI can show the
    user exactly which extra datum would sharpen the price.
    """
    checks = [
        ("city", "المدينة", True, "عالي", "الموقع هو أقوى محدد لسعر المتر."),
        ("ptype", "نوع العقار", True, "عالي", "شقة وفيلا وشاليه لكل منها سوق مختلف."),
        ("area", "المساحة", True, "عالي", "السعر الكلي = سعر المتر × المساحة."),
        ("bed", "عدد الغرف", True, "متوسط", "يفرّق بين وحدات بنفس المساحة."),
        ("bath", "عدد الحمّامات", True, "منخفض", "مؤشر مستوى وتجهيز."),
        ("finish", "التشطيب", True, "عالي", "فرق كبير بين طوب أحمر وسوبر لوكس."),
        ("completion", "جاهز أم تحت الإنشاء", True, "عالي",
         "الجاهز أغلى من الاستلام المستقبلي عادة."),
        ("district", "الحي", body.district != "Other", "عالي",
         "بدونه نستخدم متوسط المدينة كلها بدل حيّك بالظبط."),
        ("compound", "الكمبوند", body.compound != "Other", "عالي جداً",
         "بدونه لا نعرف علاوة الكمبوند؛ خطأ الكمبوندات غير المعروفة 29.2%."),
        ("developer", "المطوّر", body.developer != "Other", "متوسط",
         "اسم المطوّر يحمل علاوة سمعة وتسليم."),
        ("delivery", "تاريخ التسليم", bool(body.delivery), "متوسط",
         "كلما تأخر التسليم قلّت القيمة الحاضرة."),
        ("installment", "شروط التقسيط",
         body.installment_years == 0 or body.down_payment_pct is not None,
         "عالي", "سعر التقسيط أعلى اسمياً؛ نحوّله لقيمة نقدية حاضرة."),
        ("furnished", "مفروش؟", body.furnished != "Unknown", "منخفض",
         "الفرش يرفع القيمة خاصة في الساحلي."),
        ("seller", "البائع (مطوّر/ريسيل)", body.seller != "Unknown", "متوسط",
         "الريسيل غالباً أرخص من سعر المطوّر."),
        ("latlon", "الموقع الدقيق (إحداثيات)",
         body.lat is not None and body.lon is not None, "متوسط",
         "القرب من المحاور والخدمات يحرّك السعر داخل نفس الحي."),
        ("location_type", "كمبوند أم حي أم مدينة جديدة؟",
         body.location_type != "Unknown", "عالي",
         "يفرّق علاوة الكمبوند عن سعر الحي/المدينة الجديدة."),
        ("view", "الفيو (بحر/لاجون/حديقة…)",
         body.view != "Unknown", "عالي",
         "الفيو وحده قد يحرّك السعر 5–18% خاصة في الساحل."),
        ("orientation", "الاتجاه بحري/قبلي",
         body.orientation != "Unknown", "متوسط",
         "البحري أغلى في مصر للتهوية، والقبلي الغربي الأرخص."),
        ("floor", "الدور (الأمثل 2–4)",
         body.floor is not None, "متوسط",
         "الأرضي والأخير أرخص، و2–4 الأغلى، وبدون أسانسير العالي يخصم."),
        ("distinctive", "مميزات مميزة (ناصية/بول/حديقة…)",
         any([body.corner, body.distinctive, body.private_pool,
              body.private_garden, body.roof_terrace, body.basement,
              body.maid_room, body.driver_room, body.main_road,
              body.garden_area > 0, bool(body.land_area)]), "متوسط",
         "الناصية والبول الخاص والحديقة علاوات حقيقية في السوق."),
        ("legal_status", "الوضع القانوني", body.legal_status != "Unknown",
         "عالي", "مسجل شهر عقاري غير عقد ابتدائي غير نزاع؛ فرق سعري حقيقي."),
        ("maintenance", "حالة الصيانة والمبنى",
         body.maintenance != "Unknown", "متوسط",
         "الصيانة الضعيفة خصم مباشر ومصروف قادم."),
        ("utilities", "المرافق (غاز/كهرباء/مياه/نت)",
         body.utilities != "Unknown", "متوسط",
         "غياب مرافق أساسية يخصم ويؤخر السكن."),
        ("sea_position", "الصف/المسافة من البحر (ساحلي)",
         body.city not in ("North Coast", "Red Sea", "Ain Sokhna")
         or body.sea_row is not None or body.distance_sea_m is not None
         or body.view in ("Beachfront", "Sea"), "عالي",
         "في الساحل الصف من البحر أكبر عامل منفرد في السعر."),
    ]
    weights = {"عالي جداً": 18, "عالي": 12, "متوسط": 7, "منخفض": 3}
    total = sum(weights[c[3]] for c in checks)
    got = sum(weights[c[3]] for c in checks if c[2])
    provided = [dict(field=c[0], label_ar=c[1], impact_ar=c[3])
                for c in checks if c[2]]
    missing = [dict(field=c[0], label_ar=c[1], impact_ar=c[3],
                    effect_ar=c[4]) for c in checks if not c[2]]
    score = round(100 * got / total)
    verdict = ("بيانات قوية: التقدير في أضيق نطاق متاح" if score >= 85 else
               "بيانات جيدة: إضافة الناقص تضيّق النطاق" if score >= 65 else
               "بيانات أساسية فقط: النطاق واسع، أضف الكمبوند والحي أولاً")
    return dict(score_pct=score, verdict_ar=verdict,
                provided=provided, missing=missing)


@app.get("/health")
def health():
    return dict(status="ok", usable_listings=len(STATE["rows"]),
                dropped=STATE["dropped"], model=STATE["metrics"]["model"],
                holdout_MedAPE_pct=STATE["metrics"]["MedAPE_pct"])


CANONICAL_TYPES = ["Apartment", "Villa", "Twin House", "Townhouse",
                   "Chalet", "Penthouse", "Duplex", "Studio", "iVilla",
                   "Hotel Apartment", "Commercial", "Medical"]


@app.get("/meta")
def meta():
    rows = STATE["rows"]
    from collections import Counter
    city_type = Counter((r["city"], r["ptype"]) for r in rows)
    return dict(
        cities=sorted({r["city"] for r in rows}),
        types=[t for t in CANONICAL_TYPES
               if any(r["ptype"] == t for r in rows)],
        location_types=LOCATION_TYPES, views=VIEWS,
        coverage=dict(
            total=len(rows),
            luxury_20m_plus=sum(1 for r in rows if r["price"] >= 20_000_000),
            ultra_50m_plus=sum(1 for r in rows if r["price"] >= 50_000_000),
            max_observed_price_egp=round(max(r["price"] for r in rows)),
            north_coast_villas=city_type[("North Coast", "Villa")],
            new_capital_villas=city_type[("New Capital", "Villa")],
            note_ar="لا يوجد سقف للسعر في التقييم؛ أغلى إعلان في "
                    "المصدر نفسه فوق 100 مليون جنيه."),
        by_city={c: dict(
            districts=sorted({r["district_g"] for r in rows if r["city"] == c}),
            compounds=sorted({r["compound_g"] for r in rows if r["city"] == c}),
            developers=sorted({r["developer_g"] for r in rows if r["city"] == c}),
            types=sorted({r["ptype"] for r in rows if r["city"] == c}),
            n=sum(1 for r in rows if r["city"] == c))
            for c in sorted({r["city"] for r in rows})},
        finishes=sorted({r["finish"] for r in rows}),
        completions=sorted({r["completion"] for r in rows}),
        districts=sorted({r["district_g"] for r in rows}),
        compounds=sorted({r["compound_g"] for r in rows}),
        developers=sorted({r["developer_g"] for r in rows}),
        metrics=STATE["metrics"], best_params=STATE["best_params"])


@app.post("/predict")
def predict(body: PredictIn):
    subject = subject_row(body.city, body.ptype, body.area, body.bed,
                          body.bath, body.finish, body.completion,
                          district_g=body.district, compound_g=body.compound,
                          developer_g=body.developer, furnished=body.furnished,
                          seller=body.seller, years=0,  # cash value is invariant to buyer financing
                          down=None, delivery=body.delivery,
                          lat=body.lat, lon=body.lon)
    model_ppm, X = _predict_ppm(subject)
    tier, pool = comp_pool(STATE["rows"], body.city, body.ptype)
    comps, solver = optimal_comparables(pool, body.area, body.bed, body.ptype)
    comp_ppm = statistics.median(c["ppm_cash"] for c in comps)
    base_ppm = 0.5 * model_ppm + 0.5 * comp_ppm
    # Distinctive/luxury layer: transparent labelled assumptions, bounded
    # multiplier, NO cap on the final price (100M+ villas are real here).
    mult, adjustments, raw_mult = premium_adjustments(body)
    extras_egp, extras = extra_area_value(body, base_ppm)
    value = base_ppm * mult * body.area + extras_egp
    ppm = value / body.area
    segment, segment_ar, widen_extra, warnings, coverage = \
        segment_and_warnings(body, value, pool, tier)
    grade = ("A" if tier.startswith("same city +") and len(pool) >= 40 else
             "B" if tier.startswith("same city +") else
             "C" if "any type" in tier else "D")
    if segment != "standard" and grade == "A":
        grade = "B"          # luxury evidence is never grade-A sparse-free
    if segment == "ultra-luxury" and grade == "B":
        grade = "C"
    if coverage["city_type_n"] < 10 and grade in ("A", "B"):
        grade = "C"
    widen = {"A": 1.0, "B": 1.15, "C": 1.4, "D": 1.8}[grade] * widen_extra
    q = STATE["q80"] * widen
    lo, hi = value * math.exp(-q), value * math.exp(q)
    quality = _input_quality(body)
    grade_meaning = {
        "A": "أدلة قوية: مقارنات كثيرة من نفس المدينة والنوع",
        "B": "أدلة جيدة: نفس المدينة والنوع لكن عينة أصغر",
        "C": "أدلة محدودة: عينة صغيرة أو شريحة فاخرة نادرة المقارنات",
        "D": "أدلة ضعيفة: عينة صغيرة، النطاق واسع عمداً",
    }[grade]
    adj_txt = ("، ".join(f"{a['label_ar']} {a['pct']:+g}%"
                         for a in adjustments)
               if adjustments else "لا علاوات مميزة مُدخلة")
    extras_txt = (" + ".join(f"{e['label_ar']} {e['value_egp']:,} ج.م"
                             for e in extras) if extras else "لا مساحات إضافية")
    explanation = dict(
        headline_ar="السعر ده اتحدد إزاي؟",
        steps_ar=[
            f"١) النموذج (Ensemble من 3 موديلات) قدّر سعر المتر "
            f"{round(model_ppm):,} ج.م من مواصفات عقارك و850 إعلانًا حقيقيًا.",
            f"٢) اخترنا 8 عقارات حقيقية مشابهة بـ OR-Tools، ووسيط سعر مترها "
            f"النقدي {round(comp_ppm):,} ج.م (أسعار التقسيط محوّلة لقيمة "
            f"نقدية حاضرة بخصم 18% حتى نقارن كاش بكاش).",
            f"٣) سعر المتر الأساسي = نصف النموذج + نصف المقارنات = "
            f"{round(base_ppm):,} ج.م/م².",
            f"٤) علاوات التميّز ({adj_txt}) = معامل ×{mult:.3f}، "
            f"ومساحات إضافية: {extras_txt}. دي افتراضات تقييمية معلنة "
            "لأن بيانات التدريب لا تحتوي حقول ناصية/فيو/بول.",
            f"٥) السعر الكلي دلوقتي = {round(base_ppm):,} × {mult:.3f} × "
            f"{body.area:g} م² + {extras_egp:,} = {round(value):,} ج.م. "
            "لا يوجد سقف للسعر: فيلات الساحل والعاصمة تتجاوز 100 مليون "
            "فعلاً في بيانات المصدر.",
            "٦) النطاق حوله فاصل ثقة 80% معايَر على بيانات لم يرها النموذج، "
            "وموسّع للشريحة الفاخرة/قلة المقارنات؛ اتساعه يعكس نقص "
            "الأدلة لا خطأ حسابيًا.",
        ],
        formula_ar=f"({round(model_ppm):,} + {round(comp_ppm):,}) ÷ 2 × "
                   f"{mult:.3f} (تميّز) × {body.area:g} م² + "
                   f"{extras_egp:,} (إضافي) = {round(value):,} ج.م",
        accuracy_ar=(
            f"دقة مقاسة على 170 إعلانًا لم يرها النموذج: وسيط الخطأ "
            f"{STATE['metrics']['MedAPE_pct']}%، وداخل ±25% في "
            f"{STATE['metrics']['within_25_pct']}% من الحالات. "
            "دي أسعار عرض مطلوبة لا صفقات منفذة، فالتقدير استرشادي."),
    )
    from .data import _months_delivery
    dm = _months_delivery(body.delivery or "")
    payment = payment_breakdown(
        value, body.installment_years, body.down_payment_pct,
        delivery_months=None if dm != dm else max(0, int(dm)),
        delivery_payment_pct=body.delivery_payment_pct,
        maintenance_deposit_pct=body.maintenance_deposit_pct,
        annual_interest_pct=body.installment_interest_pct,
        payments_per_year=body.payments_per_year)
    pool_ppms = sorted(c["ppm_cash"] for c in pool)
    pool_median = statistics.median(pool_ppms)
    percentile = round(100 * sum(1 for v in pool_ppms if v <= ppm)
                       / max(1, len(pool_ppms)))
    sanity = dict(pool_median_ppm=round(pool_median),
                  subject_ppm=round(ppm), percentile=percentile,
                  vs_median_pct=round(100 * (ppm / pool_median - 1), 1),
                  verdict_ar=("سعر متر أعلى بكثير من وسيط العينة: تحقق من "
                              "الفيو/الكمبوند/المساحة" if percentile >= 90 else
                              "سعر متر أقل بكثير من وسيط العينة: تحقق من "
                              "القانوني/التشطيب/البيانات" if percentile <= 10 else
                              "سعر المتر داخل النطاق المعتاد لعينة المقارنة"))
    brokerage = value * body.brokerage_pct / 100
    registration = value * body.registration_pct / 100
    maint_pv_10y = sum(body.annual_maintenance_egp / 1.18 ** y
                       for y in range(1, 11))
    acquisition = dict(
        cash_price_egp=round(value), brokerage_pct=body.brokerage_pct,
        brokerage_egp=round(brokerage), registration_pct=body.registration_pct,
        registration_egp=round(registration),
        maintenance_deposit_egp=payment.get("maintenance_deposit", {}).get("egp", 0),
        annual_maintenance_egp=round(body.annual_maintenance_egp),
        annual_maintenance_pv_10y_egp=round(maint_pv_10y),
        total_cash_to_own_egp=round(value + brokerage + registration),
        note_ar="عمولة/تسجيل افتراضات قابلة للتعديل وليست استشارة قانونية؛ "
                "وديعة الصيانة والصيانة السنوية التزامات فوق السعر.")
    negotiation = [dict(discount_pct=d, price_egp=round(value * (1 - d / 100)))
                   for d in (0, 3, 5, 8)]
    # sensitivity: what single changes would do (premium layer only)
    sens = []
    for field, label, upd in [
            ("corner", "لو ناصية", dict(corner=True)),
            ("orientation", "لو بحري", dict(orientation="Bahari")),
            ("floor", "لو دور 3 (الأمثل)", dict(floor=3)),
            ("view", "لو فيو حديقة", dict(view="Garden")),
            ("legal", "لو مسجل شهر عقاري", dict(legal_status="Registered")),
            ("pool", "لو بول خاص", dict(private_pool=True))]:
        m2, _, _ = premium_adjustments(body.model_copy(update=upd))
        delta = base_ppm * body.area * (m2 - mult)
        if abs(delta) >= 1000:
            sens.append(dict(field=field, label_ar=label,
                             delta_egp=round(delta),
                             new_value_egp=round(value + delta)))
    return dict(
        payment=payment, acquisition=acquisition, sanity=sanity,
        negotiation_scenarios=negotiation, sensitivity=sens,
        model_only_value_egp=round(model_ppm * mult * body.area + extras_egp),
        comparables_only_value_egp=round(comp_ppm * mult * body.area + extras_egp),
        city=body.city, ptype=body.ptype, area=body.area,
        value_egp=round(value), price_now_egp=round(value),
        ppm_cash=round(ppm),
        input_quality=quality, explanation=explanation,
        confidence=dict(grade=grade, meaning_ar=grade_meaning,
                        evidence_tier=tier, pool_n=len(pool)),
        interval_80_egp=[round(lo), round(hi)],
        segment=segment, segment_ar=segment_ar, warnings_ar=warnings,
        coverage=coverage,
        premium=dict(base_ppm=round(base_ppm), multiplier=round(mult, 4),
                     raw_multiplier=raw_mult, adjustments=adjustments,
                     extras=extras, extras_egp=extras_egp,
                     note_ar="علاوات افتراضية معلنة (ناصية/فيو/بول…) "
                             "لغيابها من بيانات التدريب؛ المعامل محصور "
                             "بين 0.82 و1.55 لكن السعر النهائي بلا سقف."),
        confidence_grade=grade, evidence_tier=tier, pool_n=len(pool),
        blend=dict(model_ppm=round(model_ppm), comparables_median_ppm=round(comp_ppm),
                   weights="50% ensemble (LightGBM+HistGB+ExtraTrees) + 50% OR-Tools comparables"),
        comparables_solver=solver,
        comparables=[public_comp(c) for c in comps],
        shap_top_factors=_shap_top(X),
        rental=dict(monthly_egp=round(value * 0.055 / 12),
                    note="Indicative at 5.5% gross-yield assumption; "
                         "no rent rows in source data (Phase 2)."),
        forecast_5y=run_forecast(value, 5, body.city),
        disclaimer="Indicative only: trained on asking prices, not transactions.")


@app.get("/variables")
def variables():
    """Full price-variable catalog: what is modelled, assumed, or missing."""
    return dict(groups=[
        dict(group_ar="الموقع", modelled=["المدينة", "الحي", "الكمبوند",
             "المطور", "إحداثيات ومسافات لمحاور"],
             assumed=["كمبوند/حي/مدينة جديدة", "قرب خدمات", "قرب مواصلات",
                      "ضوضاء", "عرض شارع", "طريق رئيسي"],
             missing=["قرب مدرسة بعينها", "فيضان/صرف", "مشاريع مستقبلية مؤكدة"]),
        dict(group_ar="الوحدة", modelled=["النوع", "المساحة", "غرف", "حمام",
             "تشطيب", "جاهز/تحت الإنشاء", "مفروش", "بائع", "تسليم"],
             assumed=["ناصية", "مميز", "فيو", "بحري/قبلي", "بلكونة", "دور 2-4",
                      "أرضي/أخير", "أسانسير", "حديقة", "أرض", "بول", "روف",
                      "بدروم", "مربية/سائق", "جراج", "مخزن", "حصة أرض",
                      "مرافق", "واجهة", "كفاءة توزيع", "ارتفاع سقف"],
             missing=["حالة سباكة/كهرباء داخلية", "عزل صوت/حرارة مقاس"]),
        dict(group_ar="المبنى والقانون", modelled=[],
             assumed=["عمر مبنى", "صيانة", "مسجل/عقد/نزاع", "خدمات كمبوند"],
             missing=["رخصة/مخالفات تفصيلية", "اتحاد ملاك وديون صيانة"]),
        dict(group_ar="الساحل", modelled=["مدينة ساحلية", "نوع شاليه/فيلا"],
             assumed=["صف أول بحر", "صف من البحر", "مسافة للبحر", "لاجون"],
             missing=["حق انتفاع شاطئ", "موسمية تشغيل/إيجار فعلي"]),
        dict(group_ar="المال", modelled=["تقسيط الإعلانات محول لقيمة حاضرة"],
             assumed=["مقدم", "دفعة استلام", "وديعة صيانة", "فائدة",
                      "عدد دفعات/سنة", "عمولة", "تسجيل", "صيانة سنوية",
                      "خصم تفاوض سيناريوهات"],
             missing=["ضرائب/رسوم محدثة رسمياً", "تمويل عقاري بنكي فعلي"]),
        dict(group_ar="السوق والزمن", modelled=["تاريخ إعلان", "عمر إعلان",
             "منصة", "موثق"],
             assumed=["سيناريوهات مستقبل", "مونت كارلو"],
             missing=["صفقات منفذة", "مؤشر رسمي منشور", "عرض/طلب حي"]),
    ], accuracy_note_ar="المتغيرات الافتراضية معلنة بنسبها في كل نتيجة؛ "
                        "لا تُقدَّم كمتعلمة من البيانات.")


@app.get("/comparables")
def comparables(city: str = Query(...), ptype: str = "Apartment",
                area: float = Query(150, gt=19, lt=10001), bed: float = 3,
                k: int = Query(8, ge=1, le=20)):
    tier, pool = comp_pool(STATE["rows"], city, ptype)
    comps, solver = optimal_comparables(pool, area, bed, ptype, k=k)
    return dict(tier=tier, pool_n=len(pool), solver=solver,
                median_ppm_cash=round(statistics.median(c["ppm_cash"] for c in comps)),
                comparables=[public_comp(c) for c in comps])


@app.post("/optimize")
def optimize(body: OptimizeIn):
    return optimal_portfolio(STATE["rows"], body.budget_egp, body.max_units,
                             body.min_total_area, body.max_per_city,
                             body.city, body.ptype)


@app.post("/forecast")
def forecast_endpoint(body: ForecastIn):
    return run_forecast(body.value_egp, body.years, body.city, body.inflation)


@app.get("/drivers")
def drivers():
    import json as _json
    shap_path = APP / "artifacts" / "shap.json"
    shap_data = _json.loads(shap_path.read_text(encoding="utf-8")) if shap_path.exists() else {}
    return dict(egypt_value_drivers=DRIVERS, sources=SOURCES,
                model_feature_importance_shap=shap_data)


@app.get("/validation")
def validation():
    import json as _json
    path = APP / "artifacts" / "validation.json"
    return _json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


@app.post("/simulate")
def simulate(body: SimulateIn):
    result = monte_carlo(body.value_egp, body.years, body.runs,
                         body.growth_mean, body.volatility, body.inflation,
                         body.inflation_sd, body.egp_shock_prob,
                         body.egp_shock_pct, body.supply_pressure)
    result["user_notes"] = body.notes
    return result


@app.post("/describe")
def describe_endpoint(body: DescribeIn):
    """LLM/rules understand the Arabic description; the pricing engine
    (ensemble + OR-Tools comparables + premium layer) does the pricing.
    Missing required fields return Arabic follow-up questions instead
    of a silently-defaulted valuation."""
    parsed = llm_describe(body.text)
    params = dict(parsed["params"])
    from .llm import validate as _validate
    overrides, _ = _validate(body.overrides or {})
    params.update(overrides)
    parsed["params"] = params
    parsed["missing_required"] = [f for f in ("city", "area")
                                  if f not in params]
    parsed["ready_to_value"] = not parsed["missing_required"]
    result = dict(parsed=parsed, valuation=None, explanation=None)
    if body.value_now and parsed["ready_to_value"]:
        valuation = predict(PredictIn(**params))
        result["valuation"] = valuation
        result["explanation"] = explain_ar(valuation, parsed)
    return result


@app.get("/ai-status")
def ai_status():
    return dict(
        local_ml_model="active (LightGBM + Optuna + OR-Tools + SHAP, no key needed)",
        llm=llm_status(),
        describe_endpoint="POST /describe {text: 'وصف العقار بالعربي'}",
        how_to_enable="Sandbox: set QIMA_LLM_BASE_URL + QIMA_LLM_MODEL "
                      "(+ QIMA_LLM_API_KEY if issued), restart server. "
                      "Without them /describe uses the local Arabic "
                      "parser. See AI_ACTIVATION_AR.md. "
                      "Never commit keys to GitHub.")


@app.get("/stats")
def stats():
    by_city = {}
    for r in STATE["rows"]:
        by_city.setdefault(r["city"], []).append(r)
    cities = [dict(city=c, n=len(v),
                   median_list_ppm=round(statistics.median(x["ppm_list"] for x in v)),
                   median_cash_ppm=round(statistics.median(x["ppm_cash"] for x in v)),
                   installment_share_pct=round(100 * sum(x["pv"] < 1 for x in v) / len(v)))
              for c, v in sorted(by_city.items(), key=lambda kv: -len(kv[1]))]
    anchors = []
    if ANCHORS.exists():
        with open(ANCHORS, encoding="utf-8") as fh:
            anchors = list(csv.DictReader(fh))
    dist = sorted(r["ppm_cash"] for r in STATE["rows"])
    hist, edges = [], [0, 20000, 30000, 40000, 50000, 65000, 80000, 100000, 150000, 400000]
    for a, b in zip(edges, edges[1:]):
        hist.append(dict(from_ppm=a, to_ppm=b,
                         count=sum(1 for v in dist if a <= v < b)))
    return dict(cities=cities, anchors=anchors, ppm_cash_histogram=hist,
                metrics=STATE["metrics"])


INDEX_SHELL = """<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>قيمة QIMA — التقييم العقاري الذكي</title>
<link rel="stylesheet" href="/static/style.css"></head>
<body><div class="wrap">
<header><div><h1>قيمة <span class="gold">QIMA</span></h1>
<div class="sub">كل رقم معاه دليله: تقييم عقاري استرشادي مبني على 850 إعلانًا حقيقيًا،
نموذج LightGBM مضبوط بـ Optuna، ومقارنات ومحفظة مختارة بـ Google OR-Tools.</div></div>
<div class="badge" id="health">جارٍ الاتصال بالخادم…</div></header>
<div class="grid">
<section class="card"><h2>🏠 عقارك يساوي كام دلوقتي؟</h2>
<p class="mut">املى <b>المطلوب</b> بس وهنديك السعر فوراً. كل خانة اختيارية
تملاها بتضيّق نطاق السعر وترفع الثقة — ومكتوب جنبها تأثيرها.</p>
<h3 class="formhead">✍️ أو اوصف عقارك بكلامك والـLLM يفهمه</h3>
<p class="mut">اكتب زي ما بتتكلم: «شقة 150 متر في التجمع الخامس، دور تالت
بحري، فيو حديقة، ناصية، سوبر لوكس». الذكاء الاصطناعي يحوّل الوصف
لبيانات منظمة، والتسعير من النموذج والمقارنات — ولو ناقص معلومة
أساسية هيسألك بدل ما يخمّن.</p>
<textarea id="describeText" rows="3" style="width:100%"
placeholder="مثال: فيلا 500 متر في العاصمة الإدارية، 5 غرف، بول خاص، حديقة، تشطيب كامل، تقسيط على 10 سنين بمقدم 10%"></textarea>
<button id="describeBtn" type="button">🧠 افهم الوصف وقيّم</button>
<div id="describeOut" class="mut" aria-live="polite"></div>
<h3 class="formhead">١) بيانات مطلوبة <span class="req">لازم</span></h3>
<label>المدينة <span class="req">مطلوب</span> <span class="impact">تأثير عالي</span></label><select id="city"></select>
<label>نوع العقار <span class="req">مطلوب</span> <span class="impact">تأثير عالي</span></label><select id="ptype"></select>
<div class="row">
<div><label>المساحة م² <span class="req">مطلوب</span></label><input id="area" type="number" value="150" min="20" max="10000"></div>
<div><label>غرف <span class="req">مطلوب</span></label><input id="bed" type="number" value="3" min="0" max="20"></div>
<div><label>حمّام <span class="req">مطلوب</span></label><input id="bath" type="number" value="2" min="0" max="20"></div></div>
<label>التشطيب <span class="req">مطلوب</span> <span class="impact">تأثير عالي</span></label><select id="finish"></select>
<label>جاهز أم تحت الإنشاء <span class="req">مطلوب</span> <span class="impact">تأثير عالي</span></label><select id="completion"></select>
<h3 class="formhead">٢) بيانات اختيارية <span class="opt">بتزوّد الدقة</span></h3>
<label>الحي <span class="opt">اختياري</span> <span class="impact">تأثير عالي</span></label><select id="district"></select>
<label>الكمبوند <span class="opt">اختياري</span> <span class="impact">أهم خانة اختيارية</span></label><select id="compound"></select>
<label>المطوّر <span class="opt">اختياري</span> <span class="impact">تأثير متوسط</span></label><select id="developer"></select>
<div class="row">
<div><label>سنوات التقسيط <span class="opt">اختياري</span></label><input id="years" type="number" value="0" min="0" max="20"></div>
<div><label>المقدم % <span class="opt">اختياري</span></label><input id="down" type="number" placeholder="10" min="0" max="100"></div>
<div><label>التسليم (YYYY-MM) <span class="opt">اختياري</span></label><input id="delivery" type="text" placeholder="2028-06"></div></div>
<div class="row">
<div><label>دفعة الاستلام % <span class="opt">اختياري</span></label><input id="deliveryPay" type="number" value="0" min="0" max="60"></div>
<div><label>وديعة الصيانة % <span class="opt">اختياري</span></label><input id="maintDeposit" type="number" value="0" min="0" max="30" placeholder="8"></div>
<div><label>فائدة التقسيط السنوية %</label><input id="instInterest" type="number" value="0" min="0" max="60"></div></div>
<p class="mut">هنحسب لك الفرق بين الكاش والسعر الاسمي بالتقسيط: مقدم + دفعة استلام + وديعة صيانة + أقساط، وقيمتها الحاضرة.</p>
<div class="row">
<div><label>مفروش؟ <span class="opt">اختياري</span></label><select id="furnished"><option>Unknown</option><option>Yes</option><option>No</option></select></div>
<div><label>البائع <span class="opt">اختياري</span></label><select id="seller"><option>Unknown</option><option>Developer</option><option>Resale</option><option>Agent</option></select></div>
<div><label>الموقع الدقيق lat,lon <span class="opt">اختياري</span></label><input id="latlon" type="text" placeholder="30.03,31.47"></div></div>
<h3 class="formhead">٣) عقار مميز / فاخر <span class="opt">ناصية • فيو • فيلا</span></h3>
<p class="mut">كمبوند ولا حي ولا مدينة جديدة؟ ناصية؟ فيو بحر؟ فيلات الساحل
والعاصمة ممكن تعدّي 100 مليون — مفيش سقف للسعر عندنا، بس النطاق بيوسع
بصدق لما المقارنات الفاخرة قليلة.</p>
<div class="row">
<div><label>المكان <span class="opt">اختياري</span></label><select id="locationType">
<option value="Unknown">غير محدد</option><option value="Compound">داخل كمبوند</option>
<option value="District">حي سكني</option><option value="New City">مدينة جديدة</option>
<option value="Standalone">مبنى مستقل</option></select></div>
<div><label>الفيو <span class="opt">تأثير عالي</span></label><select id="view">
<option value="Unknown">غير محدد</option><option value="Beachfront">صف أول بحر</option>
<option value="Sea">بحر</option><option value="Lagoon">لاجون</option>
<option value="Lake">بحيرة</option><option value="Golf">جولف</option>
<option value="Park">حديقة/بارك</option><option value="Garden">حديقة داخلية</option>
<option value="Landscape">لاندسكيب</option><option value="Street">شارع</option>
<option value="Internal">داخلي</option></select></div>
<div><label>الدور <span class="opt">اختياري</span></label>
<input id="floor" type="number" placeholder="0=أرضي" min="-2" max="80"></div></div>
<div class="row">
<div><label>حديقة إضافية م²</label><input id="gardenArea" type="number" value="0" min="0" max="10000"></div>
<div><label>مساحة الأرض م² (فيلا)</label><input id="landArea" type="number" placeholder="مثال 800" min="0" max="20000"></div>
<div><label>غرف نوم إضافية؟</label><input type="text" value="في الغرف فوق" disabled></div></div>
<div class="checks">
<label><input type="checkbox" id="corner"> ناصية (كورنر)</label>
<label><input type="checkbox" id="distinctive"> عقار/موقع مميز</label>
<label><input type="checkbox" id="privatePool"> حمّام سباحة خاص</label>
<label><input type="checkbox" id="privateGarden"> حديقة خاصة</label>
<label><input type="checkbox" id="roofTerrace"> روف/تراس خاص</label>
<label><input type="checkbox" id="basement"> بدروم</label>
<label><input type="checkbox" id="maidRoom"> غرفة مربية</label>
<label><input type="checkbox" id="driverRoom"> غرفة سائق</label>
<label><input type="checkbox" id="mainRoad"> على طريق رئيسي</label>
</div>
<h3 class="formhead">٤) متغيرات السعر الدقيقة <span class="opt">بحري/قبلي • دور • بلكونة</span></h3>
<div class="row">
<div><label>الاتجاه</label><select id="orientation">
<option value="Unknown">غير محدد</option><option value="Bahari">بحري</option>
<option value="Bahari-East">بحري شرقي</option><option value="East">شرقي</option>
<option value="West">غربي</option><option value="Qibli">قبلي</option>
<option value="Qibli-West">قبلي غربي</option></select></div>
<div><label>عدد البلكونات</label><input id="balconyCount" type="number" value="0" min="0" max="10"></div>
<div><label>مساحة البلكونة م²</label><input id="balconyArea" type="number" value="0" min="0" max="500"></div></div>
<div class="row">
<div><label>إجمالي أدوار المبنى</label><input id="totalFloors" type="number" placeholder="مثال 6" min="1" max="100"></div>
<div><label>أسانسير؟</label><select id="elevator"><option value="Unknown">غير محدد</option>
<option value="Yes">يوجد</option><option value="No">لا يوجد</option></select></div>
<div><label>عمر المبنى (سنة)</label><input id="buildingAge" type="number" placeholder="0=جديد" min="0" max="150"></div></div>
<div class="row">
<div><label>الصيانة</label><select id="maintenance"><option value="Unknown">غير محدد</option>
<option value="Excellent">ممتازة</option><option value="Good">جيدة</option>
<option value="Poor">ضعيفة</option></select></div>
<div><label>الوضع القانوني</label><select id="legalStatus"><option value="Unknown">غير محدد</option>
<option value="Registered">مسجل شهر عقاري</option><option value="ContractOnly">عقد ابتدائي</option>
<option value="Dispute">نزاع</option></select></div>
<div><label>خدمات الكمبوند</label><select id="amenities"><option value="Unknown">غير محدد</option>
<option value="Premium">مميزة</option><option value="Standard">عادية</option>
<option value="Basic">أساسية</option></select></div></div>
<div class="row">
<div><label>قرب الخدمات</label><select id="proxServices"><option value="Unknown">غير محدد</option>
<option value="Excellent">ممتاز</option><option value="Good">جيد</option>
<option value="Far">بعيد</option></select></div>
<div><label>قرب المواصلات/المحاور</label><select id="proxTransport"><option value="Unknown">غير محدد</option>
<option value="Near">قريب</option><option value="Good">متوسط</option>
<option value="Far">بعيد</option></select></div>
<div><label>الضوضاء</label><select id="noiseLevel"><option value="Unknown">غير محدد</option>
<option value="Quiet">هادئ</option><option value="Moderate">متوسطة</option>
<option value="High">عالية</option></select></div></div>
<div class="row">
<div><label>عرض الشارع م</label><input id="streetWidth" type="number" placeholder="مثال 20" min="0" max="200"></div>
<div><label>أماكن جراج</label><input id="parking" type="number" value="0" min="0" max="10"></div>
<div><label>الصف من البحر (ساحل)</label><input id="seaRow" type="number" placeholder="1=أول" min="1" max="30"></div></div>
<div class="row">
<div><label>المسافة للبحر م</label><input id="distanceSea" type="number" placeholder="مثال 200" min="0" max="50000"></div>
<div><label>حصة الأرض</label><select id="landShare"><option value="Unknown">غير محدد</option>
<option value="High">كبيرة</option><option value="Normal">عادية</option></select></div>
<div><label><input type="checkbox" id="storage" style="width:auto"> مخزن خاص</label></div></div>
<h3 class="formhead">٥) مرافق وتكلفة امتلاك كاملة <span class="opt">اختياري</span></h3>
<div class="row">
<div><label>المرافق</label><select id="utilities"><option value="Unknown">غير محدد</option>
<option value="Full">كاملة غاز/كهرباء/مياه/نت</option><option value="Partial">جزئية</option>
<option value="None">بدون مرافق</option></select></div>
<div><label>الواجهة</label><select id="facade"><option value="Unknown">غير محدد</option>
<option value="Premium">مميزة</option><option value="Good">جيدة</option>
<option value="Poor">ضعيفة</option></select></div>
<div><label>التوزيع الداخلي</label><select id="layoutEff"><option value="Unknown">غير محدد</option>
<option value="Excellent">ممتاز بلا هدر</option><option value="Good">جيد</option>
<option value="Wasteful">مهدر</option></select></div></div>
<div class="row">
<div><label>ارتفاع السقف م</label><input id="ceilingH" type="number" step="0.1" placeholder="3.0" min="2" max="8"></div>
<div><label>دفعات التقسيط/سنة</label><select id="payFreq">
<option value="12">شهري 12</option><option value="4">ربع سنوي 4</option>
<option value="2">نصف سنوي 2</option><option value="1">سنوي 1</option></select></div>
<div><label>صيانة سنوية ج.م</label><input id="annualMaint" type="number" value="0" min="0"></div></div>
<div class="row">
<div><label>عمولة % (افتراض قابل للتعديل)</label><input id="brokeragePct" type="number" value="2.5" step="0.5" min="0" max="10"></div>
<div><label>تسجيل % (افتراض قابل للتعديل)</label><input id="registrationPct" type="number" value="1.5" step="0.5" min="0" max="10"></div>
<div><label>كتالوج كل المتغيرات</label><input type="text" value="/variables" disabled></div></div>
<div class="qualitybox"><div class="factor"><span>اكتمال البيانات</span>
<b id="qualityScore">—</b></div><div class="bar"><i id="qualityBar" style="width:0%"></i></div>
<div class="mut" id="qualityHint">كل ما تملا اختياري، النطاق يضيق.</div></div>
<button id="predictBtn">اعرف سعر عقارك دلوقتي</button><div class="err" id="err"></div>
<h2 style="margin-top:28px">🎯 محفظة مثلى بالميزانية</h2>
<label>الميزانية النقدية (ج.م)</label>
<input id="budget" type="number" value="15000000" min="100000" step="500000">
<div class="row">
<div><label>أقصى وحدات</label><input id="units" type="number" value="4" min="1" max="10"></div>
<div><label>أدنى مساحة كلية</label><input id="minArea" type="number" value="0" min="0"></div>
<div><label>أقصى/مدينة</label><input id="perCity" type="number" value="2" min="1" max="10"></div></div>
<button id="optBtn">ابنِ أفضل محفظة (OR-Tools)</button><div class="err" id="err2"></div>
</section>
<section>
<div class="card" id="resultCard"><h2>النتيجة</h2>
<div class="mut">اختر مواصفات العقار واضغط «احسب القيمة والدليل».</div></div>
<div class="card" id="optCard" style="margin-top:18px;display:none"></div>
<div class="card" style="margin-top:18px">
<h2>📊 توزيع سعر المتر النقدي المكافئ (850 إعلانًا حقيقيًا)</h2>
<canvas id="hist" width="900" height="260"></canvas>
<div class="mut" id="metrics"></div></div>
<div class="card" id="forecastCard" style="margin-top:18px;display:none"></div>
<div class="card" id="simCard" style="margin-top:18px">
<h2>🎬 محاكاة مونت كارلو — شوف المستقبل بيتحرك قدامك</h2>
<div class="row">
<div><label>القيمة الحالية ج.م</label><input id="simValue" type="number" value="7092992"></div>
<div><label>سنوات</label><input id="simYears" type="number" value="5" min="1" max="15"></div>
<div><label>عدد المسارات</label><input id="simRuns" type="number" value="2000" min="100" max="20000" step="500"></div></div>
<div class="row">
<div><label>نمو سنوي متوسط %</label><input id="simGrowth" type="number" value="12" step="0.5"></div>
<div><label>تقلب %</label><input id="simVol" type="number" value="7" step="0.5"></div>
<div><label>تضخم %</label><input id="simInfl" type="number" value="13" step="0.5"></div></div>
<div class="row">
<div><label>احتمال صدمة جنيه %</label><input id="simShockP" type="number" value="15" step="1"></div>
<div><label>حجم الصدمة %</label><input id="simShock" type="number" value="18" step="1"></div>
<div><label>ضغط عرض/تسليمات %</label><input id="simSupply" type="number" value="0" step="0.5"></div></div>
<label>سرعة المحاكاة</label>
<select id="simSpeed"><option value="0.5">بطيئة 0.5×</option>
<option value="1" selected>عادية 1×</option><option value="2">سريعة 2×</option>
<option value="4">خاطفة 4×</option></select>
<label>ملاحظاتك وافتراضاتك (تتسجل مع النتيجة)</label>
<input id="simNotes" type="text" placeholder="مثال: أتوقع افتتاح محور جديد قرب الكمبوند">
<button id="simBtn">▶ شغّل المحاكاة</button>
<div class="err" id="err3"></div>
<div id="simStage" class="mut" aria-live="polite"></div>
<div class="bar" style="height:18px"><i id="simBar" style="width:0%"></i></div>
<div class="mut"><span id="simCount">0</span> مسار اكتمل</div>
<canvas id="simChart" width="900" height="300"></canvas>
<div id="simResult"></div></div>
<div class="card" style="margin-top:18px"><h2>🔑 إيه اللي بيرفع قيمة العقار في مصر؟</h2>
<div id="drivers" class="mut">جارٍ التحميل…</div></div>
<div class="card" style="margin-top:18px"><h2>🎯 الدقة بصدق: بنقارن ضد إيه؟</h2>
<div id="validation" class="mut">جارٍ التحميل…</div></div>
<div class="card" style="margin-top:18px"><h2>🗺️ خريطة الأسعار — وسيط كل مدينة</h2>
<div class="scroll"><table id="cityTable"></table></div></div>
</section></div>
<footer>بيانات حقيقية CC-BY-4.0 (elsiddik/egypt-real-estate-prices-compounds-2026) —
أسعار عرض لا بيع فعلي، لذا التقييم استرشادي فقط. أسعار التقسيط محوّلة لقيمة نقدية
حاضرة بمعدل خصم 18% (افتراض مُعلّم). واجهة البرمجة: <a href="/docs">/docs</a></footer>
</div><script src="/static/app.js"></script></body></html>"""


@app.get("/", response_class=HTMLResponse)
def index():
    return INDEX_SHELL


app.mount("/static", StaticFiles(directory=APP / "frontend"), name="static")
