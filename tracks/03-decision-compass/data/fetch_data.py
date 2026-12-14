#!/usr/bin/env python3
"""Fetch REAL public data for Decision Compass. Stdlib only, no keys.
Sources: World Bank WDI API, IMF DataMapper (WEO) API, FRED fredgraph CSV.
Writes CSV+JSON next to this script + fetch_log.json. Never invents values:
missing series are recorded as gaps. Run: python3 fetch_data.py
"""
import csv, gzip, io, json, time, urllib.request, urllib.error, zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

OUT = Path(__file__).resolve().parent
UA = {"User-Agent": "decision-compass-hackathon/2.0 (public-data research)"}
TODAY = str(date.today())

WB = {  # code: (EN, AR, unit)
 "NY.GDP.MKTP.KD.ZG": ("GDP growth (annual %)","نمو الناتج المحلي","%"),
 "NY.GDP.MKTP.CD": ("GDP (current US$)","الناتج المحلي","US$"),
 "NY.GDP.PCAP.CD": ("GDP per capita (current US$)","نصيب الفرد من الناتج","US$"),
 "NY.GDP.DEFL.KD.ZG": ("GDP deflator inflation","تضخم معامل انكماش الناتج","%"),
 "FP.CPI.TOTL.ZG": ("Inflation, consumer prices (annual %)","التضخم (أسعار المستهلك)","%"),
 "PA.NUS.FCRF": ("Official exchange rate (EGP/US$)","سعر الصرف الرسمي","EGP/US$"),
 "FI.RES.TOTL.MO": ("Total reserves (months of imports)","الاحتياطي","months imports"),
 "FI.RES.TOTL.CD": ("Total reserves (current US$)","الاحتياطي الدولي","US$"),
 "GC.DOD.TOTL.GD.ZS": ("Central government debt (% GDP)","دين الحكومة المركزية","% GDP"),
 "GC.BAL.CASH.GD.ZS": ("Cash surplus/deficit (% GDP)","الفائض/العجز النقدي","% GDP"),
 "GC.REV.XGRT.GD.ZS": ("Revenue, excl. grants (% GDP)","الإيرادات بدون منح","% GDP"),
 "GC.XPN.TOTL.GD.ZS": ("Expense (% GDP)","المصروفات","% GDP"),
 "GC.TAX.TOTL.GD.ZS": ("Tax revenue (% GDP)","الإيرادات الضريبية","% GDP"),
 "GC.XPN.INTP.RV.ZS": ("Interest payments (% revenue)","مدفوعات الفوائد","% revenue"),
 "GC.XPN.INTP.ZS": ("Interest payments (% expense)","مدفوعات الفوائد من المصروفات","% expense"),
 "NE.CON.GOVT.ZS": ("Govt final consumption (% GDP)","الاستهلاك الحكومي","% GDP"),
 "DT.DOD.DECT.GN.ZS": ("External debt stocks (% GNI)","الدين الخارجي","% GNI"),
 "DT.TDS.DECT.EX.ZS": ("Total debt service (% exports)","خدمة الدين","% exports"),
 "BX.KLT.DINV.WD.GD.ZS": ("FDI net inflows (% GDP)","الاستثمار الأجنبي المباشر","% GDP"),
 "BX.TRF.PWKR.DT.GD.ZS": ("Personal remittances received (% GDP)","تحويلات العاملين","% GDP"),
 "NE.EXP.GNFS.ZS": ("Exports of goods & services (% GDP)","الصادرات","% GDP"),
 "NE.IMP.GNFS.ZS": ("Imports of goods & services (% GDP)","الواردات","% GDP"),
 "BN.CAB.XOKA.GD.ZS": ("Current account balance (% GDP)","الحساب الجاري","% GDP"),
 "SL.UEM.TOTL.ZS": ("Unemployment (% labour force)","البطالة","%"),
 "SP.POP.TOTL": ("Population, total","السكان","persons"),
 "EG.IMP.CONS.ZS": ("Energy imports, net (% energy use)","صافي واردات الطاقة","% energy use"),
 "TM.VAL.FUEL.ZS.UN": ("Fuel imports (% merchandise imports)","واردات الوقود","% merch. imports"),
 "TM.VAL.FOOD.ZS.UN": ("Food imports (% merchandise imports)","واردات الغذاء","% merch. imports"),
 "TX.VAL.FUEL.ZS.UN": ("Fuel exports (% merchandise exports)","صادرات الوقود","% merch. exports"),
 "FS.AST.PRVT.GD.ZS": ("Domestic credit to private sector (% GDP)","الائتمان للقطاع الخاص","% GDP"),
 "FR.INR.LEND": ("Lending interest rate (%)","سعر فائدة الإقراض","%"),
 "FR.INR.RINR": ("Real interest rate (%)","سعر الفائدة الحقيقي","%"),
 "FM.LBL.BMNY.GD.ZS": ("Broad money (% GDP)","السيولة المحلية","% GDP"),
 "SE.XPD.TOTL.GD.ZS": ("Govt expenditure on education (% GDP)","الإنفاق على التعليم","% GDP"),
 "SH.XPD.GHED.GD.ZS": ("Domestic govt health expenditure (% GDP)","الإنفاق الحكومي على الصحة","% GDP"),
 "MS.MIL.XPND.GD.ZS": ("Military expenditure (% GDP)","الإنفاق العسكري","% GDP"),
}
PEER_CODES = ["NY.GDP.MKTP.KD.ZG","FP.CPI.TOTL.ZG","BN.CAB.XOKA.GD.ZS","BX.TRF.PWKR.DT.GD.ZS"]
PEERS = ["EGY","MAR","JOR","TUN"]
IMF = {  # DataMapper WEO code: (EN, AR, unit)
 "NGDP_RPCH": ("Real GDP growth (IMF WEO)","نمو الناتج الحقيقي (صندوق النقد)","%"),
 "PCPIPCH": ("Inflation, avg consumer prices (IMF WEO)","التضخم (صندوق النقد)","%"),
 "GGXWDG_NGDP": ("General govt gross debt (IMF WEO)","الدين الحكومي الإجمالي (صندوق النقد)","% GDP"),
 "GGXCNL_NGDP": ("General govt net lending/borrowing (IMF WEO)","صافي إقراض/اقتراض الحكومة","% GDP"),
 "GGX_NGDP": ("General govt total expenditure (IMF WEO)","إجمالي مصروفات الحكومة","% GDP"),
 "GGR_NGDP": ("General govt revenue (IMF WEO)","إيرادات الحكومة","% GDP"),
 "BCA_NGDPD": ("Current account balance (IMF WEO)","الحساب الجاري (صندوق النقد)","% GDP"),
 "LUR": ("Unemployment rate (IMF WEO)","البطالة (صندوق النقد)","%"),
}
FRED = {  # series: (EN, AR, unit)  daily -> annual mean computed here, labelled
 "DCOILBRENTEU": ("Brent crude spot price, annual mean of daily (FRED/EIA)","خام برنت (متوسط سنوي)","US$/bbl"),
 "DGS10": ("US 10Y Treasury yield, annual mean of daily (FRED)","عائد السندات الأمريكية 10 سنوات","%"),
 "DTWEXBGS": ("Nominal broad US dollar index, annual mean (FRED)","مؤشر الدولار","index"),
}

log = {"retrieved": TODAY, "sources": [], "gaps": [], "errors": [], "attempts": []}

def get(url, timeout=30, headers=None):
    req = urllib.request.Request(url, headers=headers or UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def wb_bulk(country):
    """Official WDI bulk CSV (one request/country; per-indicator API timed out
    repeatedly on 2026-12-14 — recorded in fetch_log attempts)."""
    url = f"https://api.worldbank.org/v2/en/country/{country}?downloadformat=csv"
    z = zipfile.ZipFile(io.BytesIO(get(url, 60)))
    name = [n for n in z.namelist() if n.startswith("API_")][0]
    text = z.read(name).decode("utf-8-sig", "replace")
    lines = text.splitlines()
    meta = {"file": name, "header_lines": lines[:4]}
    rows = list(csv.DictReader(io.StringIO("\n".join(lines[4:]))))
    return url, meta, rows

def tidy(rows, wanted=None, country="EGY", year_from=2000):
    out, catalogue = [], []
    for r in rows:
        code = r.get("Indicator Code", "")
        vals = [(int(y), float(r[y])) for y in r
                if y.isdigit() and int(y) >= year_from and r[y] not in ("", None)]
        if vals:
            catalogue.append({"code": code, "indicator_en": r["Indicator Name"],
                "n_obs_2000plus": len(vals), "first_year": min(y for y,_ in vals),
                "last_year": max(y for y,_ in vals),
                "latest_value": max(vals)[1]})
        if wanted is None or code in wanted:
            en, ar, unit = (wanted or {}).get(code, (r["Indicator Name"], "", ""))
            out += [{"source":"World Bank WDI","code":code,"indicator_en":en,
                     "indicator_ar":ar,"unit":unit,"country":country,"year":y,"value":v}
                    for y, v in vals]
    return out, catalogue

def main():
    egy, peers, catalogue = [], [], []
    for country in ["EGY"] + [c for c in PEERS if c != "EGY"]:
        try:
            url, meta, rows = wb_bulk(country)
            log["attempts"].append(f"WDI bulk {country}: OK {meta}")
            if country == "EGY":
                egy, catalogue = tidy(rows, WB, country)
                full, _ = tidy(rows, None, country)
                with gzip.open(OUT/"egypt_wdi_full.csv.gz","wt",encoding="utf-8",newline="") as f:
                    w=csv.DictWriter(f,fieldnames=list(full[0].keys())); w.writeheader(); w.writerows(full)
                log["full_wdi_egypt_rows_2000plus"] = len(full)
                log["full_wdi_egypt_indicators_with_data"] = len(catalogue)
                with open(OUT/"egypt_wdi_catalogue.csv","w",newline="",encoding="utf-8") as f:
                    w=csv.DictWriter(f,fieldnames=list(catalogue[0].keys())); w.writeheader(); w.writerows(catalogue)
                have = {r["code"] for r in egy}
                for code in WB:
                    if code not in have: log["gaps"].append(f"WDI {code}: no Egypt values 2000+ in bulk file")
            else:
                p_rows, _ = tidy(rows, {c: WB[c] for c in PEER_CODES}, country)
                peers += p_rows
            print(country, "bulk OK", len(rows), "indicator rows", flush=True)
        except Exception as e:
            log["errors"].append(f"WDI bulk {country}: {type(e).__name__} {e}")
    # Egypt peer rows come from egy selection
    peers += [r for r in egy if r["code"] in PEER_CODES]
    log["sources"].append({"name":"World Bank WDI bulk CSV API",
        "url":"https://api.worldbank.org/v2/en/country/<ISO3>?downloadformat=csv",
        "license":"CC BY 4.0 (World Bank data terms)","rows":len(egy)+len(peers),
        "note":"Per-indicator JSON API timed out repeatedly this session; bulk endpoint is the same WDI database. Egypt national-accounts reporting is fiscal-year based (FY ends 30 June) per WDI country metadata."})

    imf = []
    browser_ua = {"User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126 Safari/537.36",
                  "Accept":"application/json"}
    for code, (en, ar, unit) in IMF.items():
        url = f"https://www.imf.org/external/datamapper/api/v1/{code}/EGY"
        for attempt, hdr in enumerate([UA, browser_ua], 1):
            try:
                d = json.loads(get(url, 25, hdr).decode())["values"][code]["EGY"]
                imf += [{"source":"IMF WEO via DataMapper API","code":code,"indicator_en":en,
                         "indicator_ar":ar,"unit":unit,"country":"EGY","year":int(y),"value":float(v)}
                        for y, v in d.items() if v is not None]
                log["attempts"].append(f"IMF {code}: OK attempt {attempt}, {len(d)} obs")
                break
            except Exception as e:
                log["attempts"].append(f"IMF {code}: attempt {attempt} {type(e).__name__} {e}")
                if attempt == 2: log["errors"].append(f"IMF {code}: {type(e).__name__} {e}")
    print("IMF rows", len(imf), flush=True)
    log["sources"].append({"name":"IMF WEO via DataMapper API","url":"https://www.imf.org/external/datamapper/api/v1/<code>/EGY",
        "license":"IMF data terms (attribution)","rows":len(imf),
        "note":"WEO includes IMF forecast years beyond latest actual; never treated as actuals in backtests."})

    fred = []
    for code, (en, ar, unit) in FRED.items():
        url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={code}&cosd=2000-01-01"
        for attempt in (1, 2):
            try:
                rows = list(csv.DictReader(io.StringIO(get(url, 30).decode())))
                by = defaultdict(list)
                for r in rows:
                    v = r.get(code, "")
                    if v and v != ".": by[int(r["observation_date"][:4])].append(float(v))
                fred += [{"source":"FRED (Federal Reserve Bank of St. Louis)","code":code,"indicator_en":en,
                          "indicator_ar":ar,"unit":unit,"country":"GLOBAL","year":y,
                          "value":round(sum(vs)/len(vs),4),"n_daily_obs":len(vs)}
                         for y, vs in sorted(by.items())]
                log["attempts"].append(f"FRED {code}: OK attempt {attempt}, {len(by)} annual means")
                break
            except Exception as e:
                log["attempts"].append(f"FRED {code}: attempt {attempt} {type(e).__name__} {e}")
                if attempt == 2: log["errors"].append(f"FRED {code}: {type(e).__name__} {e}")
                time.sleep(2)
    print("FRED rows", len(fred), flush=True)
    log["sources"].append({"name":"FRED fredgraph CSV","url":"https://fred.stlouisfed.org/graph/fredgraph.csv?id=<series>",
        "license":"Public (source agencies: EIA / US Treasury / Fed)","rows":len(fred),
        "note":"Annual mean of daily observations computed here; n_daily_obs kept per row."})

    for name, rows in [("egypt_worldbank", egy), ("peers_worldbank", peers),
                       ("egypt_imf_weo", imf), ("global_fred", fred)]:
        rows.sort(key=lambda r: (r["code"], r["country"], r["year"]))
        (OUT / f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
        if rows:
            with open(OUT / f"{name}.csv", "w", newline="", encoding="utf-8") as f:
                w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
        print(name, len(rows), "rows")
    log["totals"] = {"egypt_worldbank_selected": len(egy), "peers": len(peers),
                     "imf": len(imf), "fred": len(fred)}
    (OUT / "fetch_log.json").write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(log, ensure_ascii=False, indent=1)[:4000])

if __name__ == "__main__":
    main()
