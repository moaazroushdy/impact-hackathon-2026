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
    assert len(b["explanation"]["steps_ar"]) == 5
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
