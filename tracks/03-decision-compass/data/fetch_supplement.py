#!/usr/bin/env python3
"""Supplement: IMF WEO via official SDMX API (DataMapper returned 403),
Tunisia peers retry (bulk 502 first time), FRED retry. Merges into the
same CSV/JSON outputs + appends to fetch_log.json. Stdlib only."""
import csv, io, json, re, urllib.request, zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path
OUT = Path(__file__).resolve().parent
UA = {"User-Agent": "decision-compass-hackathon/2.0 (public-data research)"}
IMF = {
 "NGDP_RPCH": ("Real GDP growth (IMF WEO)","نمو الناتج الحقيقي (صندوق النقد)","%"),
 "PCPIPCH": ("Inflation, avg consumer prices (IMF WEO)","التضخم (صندوق النقد)","%"),
 "GGXWDG_NGDP": ("General govt gross debt (IMF WEO)","الدين الحكومي الإجمالي (صندوق النقد)","% GDP"),
 "GGXCNL_NGDP": ("General govt net lending/borrowing (IMF WEO)","صافي إقراض/اقتراض الحكومة","% GDP"),
 "GGX_NGDP": ("General govt total expenditure (IMF WEO)","إجمالي مصروفات الحكومة","% GDP"),
 "GGR_NGDP": ("General govt revenue (IMF WEO)","إيرادات الحكومة","% GDP"),
 "BCA_NGDPD": ("Current account balance (IMF WEO)","الحساب الجاري (صندوق النقد)","% GDP"),
 "LUR": ("Unemployment rate (IMF WEO)","البطالة (صندوق النقد)","%"),
 "NGDPD": ("GDP, current prices (IMF WEO)","الناتج المحلي (صندوق النقد)","US$ bn"),
}
FRED = {
 "DCOILBRENTEU": ("Brent crude spot price, annual mean of daily (FRED/EIA)","خام برنت (متوسط سنوي)","US$/bbl"),
 "DGS10": ("US 10Y Treasury yield, annual mean of daily (FRED)","عائد السندات الأمريكية 10 سنوات","%"),
 "DTWEXBGS": ("Nominal broad US dollar index, annual mean (FRED)","مؤشر الدولار","index"),
}
PEER_CODES = {"NY.GDP.MKTP.KD.ZG":"GDP growth (annual %)","FP.CPI.TOTL.ZG":"Inflation, consumer prices (annual %)",
              "BN.CAB.XOKA.GD.ZS":"Current account balance (% GDP)","BX.TRF.PWKR.DT.GD.ZS":"Personal remittances received (% GDP)"}
log = json.loads((OUT/"fetch_log.json").read_text(encoding="utf-8"))

def get(url, timeout=30):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read()

def save(name, rows):
    rows.sort(key=lambda r: (r["code"], r["country"], r["year"]))
    (OUT/f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    if rows:
        with open(OUT/f"{name}.csv","w",newline="",encoding="utf-8") as f:
            w=csv.DictWriter(f,fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    print(name, len(rows))

# IMF SDMX
imf = []
for code,(en,ar,unit) in IMF.items():
    url = f"https://api.imf.org/external/sdmx/2.1/data/WEO/EGY.{code}?startPeriod=2000"
    try:
        xml = get(url,30).decode("utf-8","replace")
        obs = re.findall(r'TIME_PERIOD="(\d{4})"[^>]*OBS_VALUE="([-\d.]+)"', xml)
        if not obs: obs = [(y,v) for v,y in re.findall(r'OBS_VALUE="([-\d.]+)"[^>]*TIME_PERIOD="(\d{4})"', xml)]
        imf += [{"source":"IMF WEO via SDMX API","code":code,"indicator_en":en,"indicator_ar":ar,
                 "unit":unit,"country":"EGY","year":int(y),"value":float(v)} for y,v in obs]
        log["attempts"].append(f"IMF SDMX {code}: OK {len(obs)} obs")
        print("IMF",code,len(obs), obs[-3:] if obs else "")
    except Exception as e:
        log["attempts"].append(f"IMF SDMX {code}: {type(e).__name__} {e}"); print("ERR IMF",code,e)
save("egypt_imf_weo", imf)
log["sources"].append({"name":"IMF WEO via official SDMX API (DataMapper 403 this session)",
  "url":"https://api.imf.org/external/sdmx/2.1/data/WEO/EGY.<code>?startPeriod=2000",
  "license":"IMF data terms; suggested citation in SDMX header","rows":len(imf),
  "note":"WEO vintage Oct 2026 (SDMX UPDATE_DATE 2026-10-13). Years after latest actual are IMF projections — labelled, never used as actuals in backtests."})
log["totals"]["imf"] = len(imf)

# Tunisia peers
peers = json.loads((OUT/"peers_worldbank.json").read_text(encoding="utf-8"))
peers = [r for r in peers if r["country"] != "TUN"]
try:
    z = zipfile.ZipFile(io.BytesIO(get("https://api.worldbank.org/v2/en/country/TUN?downloadformat=csv",60)))
    name = [n for n in z.namelist() if n.startswith("API_")][0]
    lines = z.read(name).decode("utf-8-sig","replace").splitlines()
    for r in csv.DictReader(io.StringIO("\n".join(lines[4:]))):
        if r["Indicator Code"] in PEER_CODES:
            peers += [{"source":"World Bank WDI","code":r["Indicator Code"],
                       "indicator_en":PEER_CODES[r["Indicator Code"]],"indicator_ar":"","unit":"",
                       "country":"TUN","year":int(y),"value":float(r[y])}
                      for y in r if y.isdigit() and int(y)>=2000 and r[y] not in ("",None)]
    log["attempts"].append("WDI bulk TUN retry: OK")
    log["errors"] = [e for e in log["errors"] if "TUN" not in e]
except Exception as e:
    log["attempts"].append(f"WDI bulk TUN retry: {type(e).__name__} {e}")
save("peers_worldbank", peers); log["totals"]["peers"] = len(peers)

# FRED one more try, longer timeout
fred = []
for code,(en,ar,unit) in FRED.items():
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={code}&cosd=2000-01-01"
    try:
        rows = list(csv.DictReader(io.StringIO(get(url,45).decode())))
        by = defaultdict(list)
        for r in rows:
            v = r.get(code,"")
            if v and v != ".": by[int(r["observation_date"][:4])].append(float(v))
        fred += [{"source":"FRED (Federal Reserve Bank of St. Louis)","code":code,"indicator_en":en,
                  "indicator_ar":ar,"unit":unit,"country":"GLOBAL","year":y,
                  "value":round(sum(vs)/len(vs),4),"n_daily_obs":len(vs)} for y,vs in sorted(by.items())]
        log["attempts"].append(f"FRED {code} retry45s: OK {len(by)} annual means")
        log["errors"] = [e for e in log["errors"] if code not in e]
    except Exception as e:
        log["attempts"].append(f"FRED {code} retry45s: {type(e).__name__} {e}")
save("global_fred", fred); log["totals"]["fred"] = len(fred)
log["supplement_retrieved"] = str(date.today())
(OUT/"fetch_log.json").write_text(json.dumps(log,ensure_ascii=False,indent=1),encoding="utf-8")
print("totals", log["totals"], "errors left", log["errors"])
