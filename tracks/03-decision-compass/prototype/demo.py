#!/usr/bin/env python3
"""Generate out/demo.html — self-contained interactive demo on REAL data.
Indicator explorer (canvas charts) + scenario what-if (transparent, labelled
illustrative coefficients) + forecast accountability table (expanding-window
backtest, zero lookahead). No external requests; data embedded at build time.
"""
import html, json
from pathlib import Path
import analytics as A
import compass as C

CHARTS = [  # (file, code, country)
 ("egypt_worldbank","FP.CPI.TOTL.ZG","EGY"),("egypt_worldbank","NY.GDP.MKTP.KD.ZG","EGY"),
 ("egypt_worldbank","PA.NUS.FCRF","EGY"),("egypt_worldbank","FI.RES.TOTL.MO","EGY"),
 ("egypt_worldbank","BX.TRF.PWKR.DT.GD.ZS","EGY"),("egypt_worldbank","BN.CAB.XOKA.GD.ZS","EGY"),
 ("egypt_worldbank","DT.DOD.DECT.GN.ZS","EGY"),("egypt_worldbank","EG.IMP.CONS.ZS","EGY"),
 ("egypt_worldbank","TM.VAL.FUEL.ZS.UN","EGY"),("egypt_worldbank","FR.INR.LEND","EGY"),
 ("egypt_imf_weo","GGXWDG_NGDP","EGY"),("egypt_imf_weo","GGXCNL_NGDP","EGY"),
 ("global_energy_eia","RBRTE","GLOBAL"),
]

def build(out_dir="out"):
    data = {}
    for fname, code, country in CHARTS:
        rows = A.load_rows(fname)
        meta = next((r for r in rows if r["code"] == code), {})
        s = A.series(rows, code, country)
        data[code] = {"en": meta.get("indicator_en", code), "ar": meta.get("indicator_ar", ""),
                      "unit": meta.get("unit", ""), "source": meta.get("source", ""),
                      "points": [[y, round(v, 3)] for y, v in s]}
    wb = A.load_rows("egypt_worldbank")
    bt = {c: A.backtest(A.series(wb, c)) for c in ("NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG")}
    elas = A.elasticity(wb, A.load_rows("global_energy_eia"))
    payload = json.dumps({"series": data, "backtest": bt, "elasticity": elas,
                          "assumptions": C.ASSUMPTIONS}, ensure_ascii=False)
    page = TEMPLATE.replace("__PAYLOAD__", payload.replace("</", "<\\/"))
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    (out / "demo.html").write_text(page, encoding="utf-8")
    # Forecast accountability log (every backtest forecast, auditable)
    lines = ["indicator,method,year,forecast,actual,error_forecast_minus_actual,rule"]
    for code, methods in bt.items():
        for m, res in methods.items():
            for r in res["rows"]:
                lines.append(f"{code},{m},{r['year']},{r['forecast']},{r['actual']:.4f},{r['error']},expanding-window: data<year only")
    (out / "forecast_accountability.csv").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out / "demo.html"

TEMPLATE = r"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>بوصلة القرار — Decision Compass · Live Demo on Real Data</title>
<style>
:root{--bg:#0b0e14;--fg:#f2f4f8;--mut:#9aa7bd;--gold:#e8b34b;--teal:#2dd4bf;--red:#ff5a5a;--card:#141a26;--line:#26314a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,"Segoe UI",Tahoma,sans-serif;padding:24px}
h1{font-size:clamp(24px,3.4vw,40px);margin:0 0 4px}.sub{color:var(--mut);max-width:90ch;line-height:1.6}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:16px;margin-top:18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}
.card h2{font-size:19px;margin:0 0 10px}.card h2 span{color:var(--gold)}
select,input[type=range]{width:100%;accent-color:var(--gold)}select{background:#0d1220;color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:9px}
canvas{width:100%;height:250px;display:block}.stat{display:flex;gap:14px;flex-wrap:wrap;color:var(--mut);margin-top:8px}
.stat b{color:var(--fg);font-size:20px}.src{color:var(--teal);font-size:13px;margin-top:6px}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{border-bottom:1px solid var(--line);padding:6px 4px;text-align:right}
th:first-child,td:first-child{text-align:left}.warn{color:var(--red)}.ok{color:var(--teal)}
.out{font-size:34px;font-weight:800;color:var(--gold)}label{color:var(--mut);display:block;margin:12px 0 4px}
.note{color:var(--mut);font-size:13.5px;line-height:1.6}.rtl{direction:rtl;text-align:right}
</style></head><body>
<h1>🧭 بوصلة القرار · Decision Compass — demo on <span style="color:var(--gold)">real data</span></h1>
<p class="sub">Every chart below is drawn from stored public series (World Bank WDI, IMF WEO Oct-2026 vintage, EIA Brent — see <b>data/DATA_CARD.md</b>). Scenario coefficients are <b class="warn">illustrative assumptions</b>, printed in full — in production they are calibrated with MoF. Backtests use expanding windows: a forecast for year <i>t</i> sees only data before <i>t</i>.</p>
<div class="grid">
<section class="card"><h2>1 · Indicator explorer <span>مستكشف المؤشرات</span></h2>
<select id="sel" aria-label="Indicator"></select><canvas id="cv" width="640" height="250"></canvas>
<div class="stat" id="stats"></div><div class="src" id="src"></div>
<p class="note">IMF debt/deficit: 2026+ are IMF projections, not actuals. WDI fiscal series for Egypt are stale (revenue/expense end 2015, central-gov debt only 2007, cash balance absent) — that gap is flagged, never filled silently.</p></section>
<section class="card"><h2>2 · Scenario what-if <span>ماذا لو؟</span></h2>
<label>Oil shock $/bbl: <b id="oilV">+10</b></label><input type="range" id="oil" min="-30" max="40" value="10" step="1">
<label>Global rates shock bp: <b id="rateV">+100</b></label><input type="range" id="rates" min="-200" max="400" value="100" step="25">
<label>EGP depreciation %: <b id="fxV">10%</b></label><input type="range" id="fx" min="0" max="40" value="10" step="1">
<div class="out" id="total"></div><div id="channels" class="note"></div>
<details><summary>Assumption box — every coefficient (افتراضات معلنة)</summary><pre id="assump" class="note" style="white-space:pre-wrap"></pre></details>
<p class="note">Real-data cross-check (descriptive, not causal): inflation ~ EGP depreciation slope <b id="elas"></b> (2001–2025). Growth ~ Brent change is weak/insignificant — Compass says so instead of inventing an oil elasticity.</p></section>
<section class="card"><h2>3 · Forecast accountability <span>محاسبة التوقعات</span></h2>
<div id="bt"></div>
<p class="note">Expanding-window 1-year-ahead backtest, 2008–2025 (n=18 each). Error = forecast − actual. Full log: <b>out/forecast_accountability.csv</b>. Lesson the tracker teaches: simple models miss inflation by ~6pp in shock years — so briefs must carry intervals, and every institutional forecast gets scored the same way when actuals land.</p>
<p class="note rtl">القرار يبقى بشريًا — البوصلة تتذكر، وتقيّم، وتُظهر حسابها.</p></section>
</div>
<script>
const D=__PAYLOAD__;
const sel=document.getElementById('sel');
Object.entries(D.series).forEach(([code,s])=>{const o=document.createElement('option');o.value=code;o.textContent=s.en+' · '+s.ar;sel.appendChild(o)});
function draw(){
 const s=D.series[sel.value],cv=document.getElementById('cv'),x=cv.getContext('2d');
 const W=cv.width,H=cv.height,P=44;x.clearRect(0,0,W,H);
 const ys=s.points.map(p=>p[1]),mn=Math.min(...ys,0),mx=Math.max(...ys);
 const X=i=>P+i*(W-2*P)/(s.points.length-1),Y=v=>H-30-(v-mn)/(mx-mn||1)*(H-60);
 x.strokeStyle='#26314a';x.beginPath();x.moveTo(P,Y(0));x.lineTo(W-P,Y(0));x.stroke();
 x.strokeStyle='#e8b34b';x.lineWidth=2.5;x.beginPath();
 s.points.forEach((p,i)=>i?x.lineTo(X(i),Y(p[1])):x.moveTo(X(i),Y(p[1])));x.stroke();
 x.fillStyle='#2dd4bf';s.points.forEach((p,i)=>{x.beginPath();x.arc(X(i),Y(p[1]),3,0,7);x.fill()});
 x.fillStyle='#9aa7bd';x.font='12px system-ui';
 x.fillText(s.points[0][0],P,H-8);x.fillText(s.points.at(-1)[0],W-P-28,H-8);
 x.fillText(mx.toFixed(1),4,Y(mx)+4);x.fillText(mn.toFixed(1),4,Y(mn)+4);
 const last=s.points.at(-1),peak=s.points.reduce((a,b)=>b[1]>a[1]?b:a);
 document.getElementById('stats').innerHTML=`<span>Latest <b>${last[1]} ${s.unit}</b> (${last[0]})</span><span>Peak <b>${peak[1]}</b> (${peak[0]})</span><span>n=<b>${s.points.length}</b> yrs</span>`;
 document.getElementById('src').textContent='Source: '+s.source+' · code '+sel.value;
}
sel.onchange=draw;draw();
const A=D.assumptions;
function scen(){
 const oil=+document.getElementById('oil').value,rates=+document.getElementById('rates').value,fx=+document.getElementById('fx').value;
 document.getElementById('oilV').textContent=(oil>=0?'+':'')+oil;
 document.getElementById('rateV').textContent=(rates>=0?'+':'')+rates;
 document.getElementById('fxV').textContent=fx+'%';
 const o=(A.oil_usd_per_bbl.fuel_subsidy_pp_gdp+A.oil_usd_per_bbl.energy_revenue_pp_gdp)*oil/10;
 const r=A.global_rates_bp.debt_service_pp_gdp*rates/100;
 const f=(A.egp_depreciation_pct.fx_debt_valuation_pp_gdp+A.egp_depreciation_pct.import_bill_pp_gdp+A.egp_depreciation_pct.export_tourism_gain_pp_gdp)*fx/10;
 document.getElementById('total').textContent=(o+r+f>=0?'+':'')+(o+r+f).toFixed(2)+' pp of GDP';
 document.getElementById('channels').innerHTML=`Oil ${o>=0?'+':''}${o.toFixed(2)} · Rates ${r>=0?'+':''}${r.toFixed(2)} · FX ${f>=0?'+':''}${f.toFixed(2)} pp of GDP (illustrative)`;
}
['oil','rates','fx'].forEach(id=>document.getElementById(id).oninput=scen);scen();
document.getElementById('assump').textContent=JSON.stringify(A,null,1);
const e=D.elasticity.inflation_on_egp_depreciation_same_year;
document.getElementById('elas').textContent=e.slope.toFixed(2)+'pp inflation per 1% depreciation (approx '+(e.slope*10).toFixed(1)+'pp per 10%), R2='+e.r2.toFixed(2)+', n='+e.n;
let h='';
for(const [code,methods] of Object.entries(D.backtest)){
 h+=`<p class="note"><b>${code==='FP.CPI.TOTL.ZG'?'Inflation':'GDP growth'}</b></p><table><tr><th>Method</th><th>MAE</th><th>RMSE</th><th>Bias</th></tr>`;
 for(const [m,r] of Object.entries(methods))h+=`<tr><td>${m}</td><td>${r.mae}</td><td>${r.rmse}</td><td>${r.bias}</td></tr>`;
 h+='</table>';
}
document.getElementById('bt').innerHTML=h;
</script></body></html>
"""

if __name__ == "__main__":
    print(build())
