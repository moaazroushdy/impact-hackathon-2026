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
    area: float = Field(gt=19, lt=3001, examples=[150])
    bed: float = Field(default=3, ge=0, le=20)
    bath: float = Field(default=2, ge=0, le=20)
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


@app.get("/health")
def health():
    return dict(status="ok", usable_listings=len(STATE["rows"]),
                dropped=STATE["dropped"], model=STATE["metrics"]["model"],
                holdout_MedAPE_pct=STATE["metrics"]["MedAPE_pct"])


@app.get("/meta")
def meta():
    rows = STATE["rows"]
    return dict(
        cities=sorted({r["city"] for r in rows}),
        types=sorted({r["ptype"] for r in rows}),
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
                          seller=body.seller, years=body.installment_years,
                          down=body.down_payment_pct, delivery=body.delivery,
                          lat=body.lat, lon=body.lon)
    model_ppm, X = _predict_ppm(subject)
    tier, pool = comp_pool(STATE["rows"], body.city, body.ptype)
    comps, solver = optimal_comparables(pool, body.area, body.bed, body.ptype)
    comp_ppm = statistics.median(c["ppm_cash"] for c in comps)
    ppm = 0.5 * model_ppm + 0.5 * comp_ppm
    grade = ("A" if tier.startswith("same city +") and len(pool) >= 40 else
             "B" if tier.startswith("same city +") else
             "C" if "any type" in tier else "D")
    widen = {"A": 1.0, "B": 1.15, "C": 1.4, "D": 1.8}[grade]
    q = STATE["q80"] * widen
    lo, hi = ppm * math.exp(-q), ppm * math.exp(q)
    value = ppm * body.area
    return dict(
        city=body.city, ptype=body.ptype, area=body.area,
        value_egp=round(value), ppm_cash=round(ppm),
        interval_80_egp=[round(lo * body.area), round(hi * body.area)],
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


@app.get("/comparables")
def comparables(city: str = Query(...), ptype: str = "Apartment",
                area: float = Query(150, gt=19, lt=3001), bed: float = 3,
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


@app.get("/ai-status")
def ai_status():
    import os
    return dict(
        local_ml_model="active (LightGBM + Optuna + OR-Tools + SHAP, no key needed)",
        llm_explanations=("enabled" if os.environ.get("QIMA_LLM_API_KEY")
                          else "disabled (optional)"),
        how_to_enable="Set QIMA_LLM_API_KEY (+ optional QIMA_LLM_BASE_URL, "
                      "QIMA_LLM_MODEL) in environment, restart server. "
                      "See AI_ACTIVATION_AR.md. Never commit keys to GitHub.")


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
<section class="card"><h2>🏠 قيّم عقارك</h2>
<label>المدينة</label><select id="city"></select>
<label>نوع العقار</label><select id="ptype"></select>
<div class="row">
<div><label>المساحة م²</label><input id="area" type="number" value="150" min="20" max="3000"></div>
<div><label>غرف</label><input id="bed" type="number" value="3" min="0" max="20"></div>
<div><label>حمّام</label><input id="bath" type="number" value="2" min="0" max="20"></div></div>
<label>التشطيب</label><select id="finish"></select>
<label>حالة الإتمام</label><select id="completion"></select>
<label>الحي</label><select id="district"></select>
<label>الكمبوند</label><select id="compound"></select>
<label>المطوّر</label><select id="developer"></select>
<div class="row">
<div><label>سنوات التقسيط</label><input id="years" type="number" value="0" min="0" max="20"></div>
<div><label>المقدم %</label><input id="down" type="number" placeholder="10" min="0" max="100"></div>
<div><label>التسليم (YYYY-MM)</label><input id="delivery" type="text" placeholder="2028-06"></div></div>
<div class="row">
<div><label>مفروش؟</label><select id="furnished"><option>Unknown</option><option>Yes</option><option>No</option></select></div>
<div><label>البائع</label><select id="seller"><option>Unknown</option><option>Developer</option><option>Resale</option><option>Agent</option></select></div>
<div><label>خط العرض/الطول</label><input id="latlon" type="text" placeholder="30.03,31.47"></div></div>
<button id="predictBtn">احسب القيمة والدليل</button><div class="err" id="err"></div>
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
