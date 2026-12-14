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
