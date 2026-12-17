"""QIMA API tests — real model artifacts, real data, no mocks."""
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_health():
    with client:
        r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["usable_listings"] == 850
    assert 0 < body["holdout_MedAPE_pct"] < 60


def test_predict_new_cairo():
    with client:
        r = client.post("/predict", json=dict(
            city="New Cairo", ptype="Apartment", area=150, bed=3, bath=2,
            finish="Fully Finished", completion="Ready"))
    assert r.status_code == 200
    b = r.json()
    assert b["value_egp"] > 0
    assert b["interval_80_egp"][0] < b["value_egp"] < b["interval_80_egp"][1]
    assert len(b["comparables"]) == 8
    assert b["confidence_grade"] in "ABCD"
    assert b["shap_top_factors"]
    assert "OR-Tools" in b["comparables_solver"] or "fallback" in b["comparables_solver"]


def test_predict_explains_price_and_missing_data():
    with client:
        r = client.post("/predict", json=dict(
            city="New Cairo", ptype="Apartment", area=150, bed=3, bath=2,
            finish="Fully Finished", completion="Ready"))
        full = client.post("/predict", json=dict(
            city="New Cairo", ptype="Apartment", area=150, bed=3, bath=2,
            finish="Fully Finished", completion="Ready",
            district="Fifth Settlement", compound="Mivida",
            developer="Emaar", furnished="No", seller="Resale",
            delivery="2027-01", lat=30.03, lon=31.47))
    b = r.json()
    assert b["price_now_egp"] == b["value_egp"] > 0
    assert len(b["explanation"]["steps_ar"]) == 6
    assert "÷ 2" in b["explanation"]["formula_ar"]
    missing = {m["field"] for m in b["input_quality"]["missing"]}
    assert {"district", "compound", "developer"} <= missing
    assert all(m["effect_ar"] for m in b["input_quality"]["missing"])
    assert b["confidence"]["meaning_ar"]
    # more data given -> higher completeness score
    assert full.json()["input_quality"]["score_pct"] > \
        b["input_quality"]["score_pct"]


def test_predict_validation():
    with client:
        r = client.post("/predict", json=dict(city="Cairo", area=5))
    assert r.status_code == 422


def test_comparables_diversity():
    with client:
        r = client.get("/comparables", params=dict(city="New Cairo", area=150, k=8))
    assert r.status_code == 200
    comps = r.json()["comparables"]
    from collections import Counter
    assert max(Counter(c["compound"] for c in comps).values()) <= 2


def test_optimize_portfolio_respects_budget():
    with client:
        r = client.post("/optimize", json=dict(
            budget_egp=15_000_000, max_units=4, max_per_city=2))
    assert r.status_code == 200
    b = r.json()
    assert b["selected"], b
    assert b["total_cost_egp"] <= 15_000_000
    assert len(b["selected"]) <= 4
    from collections import Counter
    assert max(Counter(c["city"] for c in b["selected"]).values()) <= 2


def test_optimize_infeasible_is_honest():
    with client:
        r = client.post("/optimize", json=dict(
            budget_egp=100_000, max_units=4, min_total_area=5000))
    assert r.status_code == 200
    assert r.json()["status"] == "infeasible"


def test_stats_and_frontend():
    with client:
        s = client.get("/stats")
        home = client.get("/")
        js = client.get("/static/app.js")
    assert s.status_code == 200 and s.json()["cities"]
    assert home.status_code == 200 and "QIMA" in home.text
    assert js.status_code == 200


def test_forecast_bands_and_drivers():
    with client:
        f = client.post("/forecast", json=dict(value_egp=7_092_992, years=5,
                                               city="New Cairo"))
        d = client.get("/drivers")
        v = client.get("/validation")
    assert f.status_code == 200
    sc = f.json()["scenarios"]
    assert set(sc) == {"conservative", "base", "upside"}
    y5 = sc["base"]["years"][4]
    assert y5["low_egp"] < y5["base_egp"] < y5["high_egp"]
    assert y5["base_real_egp"] < y5["base_egp"]  # inflation illusion exposed
    assert len(d.json()["egypt_value_drivers"]) >= 8
    assert v.json()["group_compound_holdout"]["MedAPE_pct"] < 30


def test_simulate_and_ai_status():
    with client:
        s = client.post("/simulate", json=dict(value_egp=7_092_992, years=5,
                                               runs=1000, notes="test"))
        a = client.get("/ai-status")
    assert s.status_code == 200
    b = s.json()
    assert len(b["bands"]) == 5 and len(b["sample_paths"]) == 60
    assert b["bands"][4]["p10_egp"] < b["bands"][4]["p50_egp"] < b["bands"][4]["p90_egp"]
    assert 0 <= b["bands"][4]["prob_beat_inflation_pct"] <= 100
    assert "no key needed" in a.json()["local_ml_model"]


def test_luxury_villas_no_price_cap():
    with client:
        nc = client.post("/predict", json=dict(
            city="North Coast", ptype="Villa", area=650, bed=6, bath=6,
            finish="Super Lux", completion="Ready", location_type="Compound",
            view="Beachfront", sea_row=1, corner=True, distinctive=True,
            private_pool=True, garden_area=300, land_area=1000,
            orientation="Bahari")).json()
        cap = client.post("/predict", json=dict(
            city="New Capital", ptype="Villa", area=500, bed=5, bath=5,
            location_type="Compound", view="Park", corner=True,
            private_pool=True, land_area=750)).json()
    # 100M+ is reachable, never clipped
    assert nc["value_egp"] > 100_000_000, nc["value_egp"]
    assert nc["segment"] == "ultra-luxury" and nc["warnings_ar"]
    assert nc["premium"]["multiplier"] > 1.2
    assert cap["value_egp"] > 20_000_000
    assert cap["segment"] in ("luxury", "ultra-luxury")
    assert cap["interval_80_egp"][0] < cap["value_egp"] < cap["interval_80_egp"][1]


def test_hedonic_variables_move_price():
    base = dict(city="New Cairo", ptype="Apartment", area=180, bed=3, bath=2)
    with client:
        plain = client.post("/predict", json=base).json()
        sweet = client.post("/predict", json={**base, "corner": True,
            "orientation": "Bahari", "floor": 3, "total_floors": 6,
            "elevator": "Yes", "balcony_count": 2, "view": "Garden"}).json()
        weak = client.post("/predict", json={**base,
            "orientation": "Qibli-West", "floor": 6, "total_floors": 6,
            "elevator": "No", "noise_level": "High"}).json()
    assert sweet["value_egp"] > plain["value_egp"] > weak["value_egp"]
    labels = {a["field"] for a in sweet["premium"]["adjustments"]}
    assert {"corner", "orientation", "floor", "balcony"} <= labels


def test_installment_vs_cash_breakdown():
    with client:
        r = client.post("/predict", json=dict(
            city="New Cairo", ptype="Apartment", area=150, bed=3, bath=2,
            installment_years=8, down_payment_pct=10,
            delivery_payment_pct=10, maintenance_deposit_pct=8,
            delivery="2028-06")).json()
    pay = r["payment"]
    assert pay["mode"] == "installment"
    assert pay["nominal_total_egp"] > pay["cash_equivalent_egp"] == r["value_egp"]
    assert pay["financing_premium_pct"] > 20
    assert pay["maintenance_deposit"]["egp"] > 0
    assert pay["installments"]["monthly_egp"] > 0
    pv_sum = (pay["down_payment"]["pv_egp"] + pay["delivery_payment"]["pv_egp"]
              + pay["installments"]["pv_egp"])
    assert abs(pv_sum - pay["cash_equivalent_egp"]) < 0.01 * pay["cash_equivalent_egp"]


def test_completeness_layer():
    base = dict(city="New Cairo", ptype="Apartment", area=150, bed=3, bath=2)
    with client:
        cash = client.post("/predict", json=base).json()
        inst = client.post("/predict", json={**base, "installment_years": 8,
            "down_payment_pct": 10, "payments_per_year": 4,
            "brokerage_pct": 2.5, "registration_pct": 1.5,
            "annual_maintenance_egp": 60000,
            "utilities": "Full", "facade": "Premium",
            "layout_efficiency": "Excellent"}).json()
        meta = client.get("/meta").json()
        variables = client.get("/variables").json()
    # cash value invariant to financing choice (utilities etc. aside,
    # compare same property cash vs installment separately)
    with client:
        same_inst = client.post("/predict", json={**base,
            "installment_years": 8, "down_payment_pct": 10}).json()
    assert same_inst["value_egp"] == cash["value_egp"]
    assert inst["value_egp"] > cash["value_egp"]  # utilities/facade/layout
    assert inst["acquisition"]["total_cash_to_own_egp"] > inst["value_egp"]
    assert inst["payment"]["installments"]["payments_per_year"] == 4
    assert inst["sanity"]["pool_median_ppm"] > 0
    assert len(inst["negotiation_scenarios"]) == 4
    assert inst["sensitivity"]
    assert meta["by_city"]["New Cairo"]["compounds"]
    assert len(variables["groups"]) == 6


def test_describe_arabic_rules_fallback():
    with client:
        r = client.post("/describe", json=dict(text=(
            "شقة 150 متر في التجمع الخامس، 3 غرف و2 حمام، دور تالت بحري، "
            "فيو حديقة، ناصية، سوبر لوكس، جاهزة للسكن، بلكونة")))
    assert r.status_code == 200
    b = r.json()
    p = b["parsed"]["params"]
    assert p["city"] == "New Cairo" and p["area"] == 150
    assert p["bed"] == 3 and p["bath"] == 2 and p["floor"] == 3
    assert p["orientation"] == "Bahari" and p["view"] == "Garden"
    assert p["corner"] is True and p["finish"] == "Fully Finished"
    assert b["parsed"]["ready_to_value"] is True
    assert b["valuation"]["value_egp"] > 0
    assert b["explanation"]["text_ar"]


def test_describe_missing_asks_questions():
    with client:
        r = client.post("/describe", json=dict(
            text="شقة حلوة أوي فيو حديقة"))
    b = r.json()
    assert b["parsed"]["ready_to_value"] is False
    assert set(b["parsed"]["missing_required"]) == {"city", "area"}
    assert b["valuation"] is None
    assert b["parsed"]["questions_ar"]


def test_describe_installment_and_villa():
    with client:
        r = client.post("/describe", json=dict(text=(
            "فيلا 500 متر في العاصمة الإدارية، 5 غرف، بول خاص، "
            "تقسيط على 10 سنين بمقدم 10%")))
    p = r.json()["parsed"]["params"]
    assert p["ptype"] == "Villa" and p["private_pool"] is True
    assert p["installment_years"] == 10 and p["down_payment_pct"] == 10
    assert r.json()["valuation"]["payment"]["mode"] != "cash"


def test_ai_status_llm_modes():
    with client:
        r = client.get("/ai-status")
    b = r.json()
    assert b["llm"]["mode"] in ("sandbox-llm", "local-rules-fallback")
    assert "/describe" in b["describe_endpoint"]
