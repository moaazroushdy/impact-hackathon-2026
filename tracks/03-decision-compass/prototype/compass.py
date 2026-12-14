#!/usr/bin/env python3
"""بوصلة القرار — Decision Compass prototype (stdlib only).
Fetch-or-fallback World Bank indicators for Egypt + scenario calculator
+ AR/EN brief generator. All scenario coefficients are ILLUSTRATIVE
assumptions, labelled as such — not official MoF sensitivities.
"""
import argparse, html, json, sys, urllib.request, urllib.error
from datetime import date
from pathlib import Path

INDICATORS = {
    "NY.GDP.MKTP.KD.ZG": ("GDP growth (annual %)", "نمو الناتج المحلي (٪ سنويًا)"),
    "FP.CPI.TOTL.ZG": ("Inflation, consumer prices (annual %)", "التضخم (٪ سنويًا)"),
    "GC.DOD.TOTL.GD.ZS": ("Central government debt (% of GDP)", "دين الحكومة المركزية (٪ من الناتج)"),
    "GC.BAL.CASH.GD.ZS": ("Cash surplus/deficit (% of GDP)", "الفائض/العجز النقدي (٪ من الناتج)"),
    "PA.NUS.FCRF": ("Official exchange rate (EGP per US$)", "سعر الصرف الرسمي (جنيه/دولار)"),
    "FI.RES.TOTL.MO": ("Total reserves (months of imports)", "الاحتياطي (شهور واردات)"),
}
# Cached fallback sample (labelled, approximate recent values for demo only)
FALLBACK = {
    "NY.GDP.MKTP.KD.ZG": [(2023, 3.76), (2022, 6.59)],
    "FP.CPI.TOTL.ZG": [(2023, 33.9), (2022, 13.9)],
    "GC.DOD.TOTL.GD.ZS": [(2022, 88.5)],
    "GC.BAL.CASH.GD.ZS": [(2022, -6.2)],
    "PA.NUS.FCRF": [(2023, 30.6), (2022, 19.2)],
    "FI.RES.TOTL.MO": [(2023, 5.4)],
}

# ILLUSTRATIVE assumption coefficients (pp of GDP per unit shock).
# In production these are estimated/calibrated with MoF and shown with CIs.
ASSUMPTIONS = {
    "oil_usd_per_bbl": {  # +$10/bbl
        "fuel_subsidy_pp_gdp": 0.35, "energy_revenue_pp_gdp": -0.10,
        "note_en": "Net importer position assumed; subsidy pass-through partial.",
        "note_ar": "افتراض: مصر مستورد صافٍ؛ تمرير جزئي للدعم."},
    "global_rates_bp": {  # +100bp
        "debt_service_pp_gdp": 0.45, "refinancing_share": 0.35,
        "note_en": "Only refinanced share reprices in year 1.",
        "note_ar": "الجزء المُعاد تمويله فقط يُعاد تسعيره في السنة الأولى."},
    "egp_depreciation_pct": {  # +10% depreciation
        "fx_debt_valuation_pp_gdp": 2.8, "import_bill_pp_gdp": 0.30,
        "export_tourism_gain_pp_gdp": -0.25,
        "note_en": "Valuation effect on FX-denominated debt dominates year 1.",
        "note_ar": "أثر تقييم الدين بالعملة الأجنبية هو الغالب في السنة الأولى."},
}

def fetch_world_bank(timeout=20):
    """Return (data dict, source label). Tries real API, falls back labelled."""
    base = "https://api.worldbank.org/v2/country/EGY/indicator/"
    try:
        data = {}
        for code in INDICATORS:  # API rejects ';'-joined indicators here
            try:
                url = f"{base}{code}?format=json&per_page=50&date=2000:2026"
                req = urllib.request.Request(url, headers={"User-Agent": "decision-compass-prototype"})
                with urllib.request.urlopen(req, timeout=timeout) as r:
                    payload = json.loads(r.read().decode("utf-8"))
                rows = payload[1] if len(payload) > 1 else []
                vals = [(int(x["date"]), float(x["value"])) for x in (rows or [])
                        if x.get("value") is not None]
                if vals:
                    data[code] = sorted(vals, reverse=True)
            except Exception:
                continue  # partial real data beats all-or-nothing; labelled below
        if data:
            missing = [c for c in INDICATORS if c not in data]
            note = f"; missing {missing}" if missing else ""
            return data, f"REAL World Bank API ({base}<indicator>?format=json) fetched {date.today()}{note}"
        raise ValueError("empty API response")
    except Exception as e:  # labelled fallback, never silent
        return ({k: list(v) for k, v in FALLBACK.items()},
                f"FALLBACK cached sample (API failed: {type(e).__name__}: {e}) — labelled demo data, NOT live")

def scenario(oil=10.0, rates_bp=100.0, egp_dep=10.0):
    a = ASSUMPTIONS
    oil_net = (a["oil_usd_per_bbl"]["fuel_subsidy_pp_gdp"]
               + a["oil_usd_per_bbl"]["energy_revenue_pp_gdp"]) * oil / 10
    rate_net = a["global_rates_bp"]["debt_service_pp_gdp"] * rates_bp / 100
    fx_net = (a["egp_depreciation_pct"]["fx_debt_valuation_pp_gdp"]
              + a["egp_depreciation_pct"]["import_bill_pp_gdp"]
              + a["egp_depreciation_pct"]["export_tourism_gain_pp_gdp"]) * egp_dep / 10
    return {"oil_pp_gdp": round(oil_net, 2), "rates_pp_gdp": round(rate_net, 2),
            "fx_pp_gdp": round(fx_net, 2),
            "total_pp_gdp": round(oil_net + rate_net + fx_net, 2),
            "shocks": {"oil_usd": oil, "rates_bp": rates_bp, "egp_dep_pct": egp_dep}}

def brief_md(data, source, sc):
    lines = [f"# بوصلة القرار | Decision Compass — Brief {date.today()}",
             f"\n**Data source / مصدر البيانات:** {source}\n",
             "## المؤشرات | Indicators (Egypt, latest available)\n",
             "| Indicator | المؤشر | Year | Value |", "|---|---|---|---|"]
    for code, (en, ar) in INDICATORS.items():
        vals = data.get(code, [])
        y, v = vals[0] if vals else ("—", "n/a")
        lines.append(f"| {en} | {ar} | {y} | {v if v=='n/a' else round(v,2)} |")
    missing = [INDICATORS[c][0] for c in INDICATORS if not data.get(c)]
    if missing:
        lines.append(f"\n> 🔎 **Gap detected / فجوة مكتشفة:** {'; '.join(missing)} — absent in WDI for Egypt; "
                     "authoritative source = MoF monthly financial report. "
                     "غير متاحة في بيانات البنك الدولي لمصر؛ المصدر المعتمد: التقرير المالي الشهري لوزارة المالية.")
    s = sc["shocks"]
    lines += ["\n## سيناريو الصدمة | Shock scenario",
              f"Oil +${s['oil_usd']}/bbl · Global rates +{s['rates_bp']}bp · EGP −{s['egp_dep_pct']}%",
              f"\n- Oil channel / قناة النفط: **{sc['oil_pp_gdp']:+.2f} pp of GDP** — {ASSUMPTIONS['oil_usd_per_bbl']['note_en']}",
              f"- Rates channel / قناة الفائدة: **{sc['rates_pp_gdp']:+.2f} pp of GDP** — {ASSUMPTIONS['global_rates_bp']['note_en']}",
              f"- FX channel / قناة سعر الصرف: **{sc['fx_pp_gdp']:+.2f} pp of GDP** — {ASSUMPTIONS['egp_depreciation_pct']['note_en']}",
              f"- **Total illustrative fiscal pressure / إجمالي الضغط المالي التوضيحي: {sc['total_pp_gdp']:+.2f} pp of GDP**",
              "\n> ⚠️ Coefficients are ILLUSTRATIVE assumptions for demo, not official MoF sensitivities. "
              "المعاملات افتراضات توضيحية للعرض، ليست حساسيات رسمية من وزارة المالية.",
              "\n## التوصية | Recommendation",
              "Assistant, not replacement: present 3 alternatives (absorb / pass-through phased / hedge+refinance) "
              "with provenance-linked evidence; decision stays with the policymaker. "
              "مساعد لا بديل: تُعرض 3 بدائل بأدلة موثقة المصدر، والقرار لصانع السياسة."]
    return "\n".join(lines) + "\n"

def brief_html(md_text):
    body = html.escape(md_text).replace("\n", "<br>\n")
    return ("<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'>"
            "<title>بوصلة القرار — Decision Compass Brief</title>"
            "<style>body{font-family:system-ui;max-width:820px;margin:2rem auto;padding:0 1rem;line-height:1.7}"
            "</style><body>" + body + "</body></html>\n")

def main(argv=None):
    p = argparse.ArgumentParser(description="Decision Compass prototype")
    p.add_argument("--oil", type=float, default=10.0)
    p.add_argument("--rates-bp", type=float, default=100.0)
    p.add_argument("--egp-dep", type=float, default=10.0)
    p.add_argument("--out", default="out")
    p.add_argument("--offline", action="store_true", help="force labelled fallback")
    p.add_argument("--list", action="store_true", help="list real series in ../data")
    p.add_argument("--indicator", help="print one real series by code")
    p.add_argument("--backtest", help="expanding-window backtest for a WDI code")
    p.add_argument("--demo", action="store_true", help="build out/demo.html + accountability log")
    a = p.parse_args(argv)
    if a.list or a.indicator or a.backtest or a.demo:
        import analytics as A
        if a.list:
            for c in A.catalogue():
                print(f"{c['source']:28s} {c['code']:22s} {c['first']}-{c['last']} n={c['n']:3d} {c['en']}")
            return 0
        if a.indicator:
            for fname in ("egypt_worldbank","egypt_imf_weo","global_energy_eia"):
                rows=A.load_rows(fname); s=A.series(rows,a.indicator,"GLOBAL" if fname=="global_energy_eia" else "EGY")
                if s:
                    print(fname,a.indicator); [print(y,round(v,4)) for y,v in s]; return 0
            print("not found in local real data:",a.indicator); return 2
        if a.backtest:
            bt=A.backtest(A.series(A.load_rows("egypt_worldbank"),a.backtest))
            print(json.dumps({m:{k:v[k] for k in ("n","mae","rmse","bias")} for m,v in bt.items()},indent=1))
            print("Rule: forecast for year t uses only data < t (zero lookahead).")
            return 0
        if a.demo:
            import demo; print("Built",demo.build(a.out)); return 0
    if a.offline:
        data, source = {k: list(v) for k, v in FALLBACK.items()}, "FALLBACK cached sample (--offline) — labelled demo data, NOT live"
    else:
        data, source = fetch_world_bank()
    sc = scenario(a.oil, a.rates_bp, a.egp_dep)
    md = brief_md(data, source, sc)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    (out / "brief.md").write_text(md, encoding="utf-8")
    (out / "brief.html").write_text(brief_html(md), encoding="utf-8")
    (out / "scenario.json").write_text(json.dumps(
        {"source": source, "scenario": sc, "assumptions": ASSUMPTIONS},
        ensure_ascii=False, indent=2), encoding="utf-8")
    print(source)
    print(json.dumps(sc, ensure_ascii=False))
    print(f"Wrote {out}/brief.md, brief.html, scenario.json")
    return 0

if __name__ == "__main__":
    sys.exit(main())
