#!/usr/bin/env python3
"""Build presentation.html (legendary story + interactive keynote) from REAL
data in data/. Story: legendary-presentations skill; renderer:
interactive-presentation skill. Run: python3 build_presentation.py"""
import json, sys
from pathlib import Path
sys.path.insert(0, "prototype")
import analytics as A

wb, imf, eia = A.load_rows("egypt_worldbank"), A.load_rows("egypt_imf_weo"), A.load_rows("global_energy_eia")
S = lambda rows, c, ctry="EGY": A.series(rows, c, ctry)
bt_inf = A.backtest(S(wb, "FP.CPI.TOTL.ZG")); bt_gro = A.backtest(S(wb, "NY.GDP.MKTP.KD.ZG"))
elas = A.elasticity(wb, eia)["inflation_on_egp_depreciation_same_year"]

def svg_line(points, color="#e8b34b", w=760, h=240, unit="%", proj_from=None):
    ys = [v for _, v in points]; mn, mx = min(ys + [0]), max(ys)
    X = lambda i: 46 + i * (w - 70) / (len(points) - 1)
    Y = lambda v: h - 28 - (v - mn) / (mx - mn or 1) * (h - 56)
    path = " ".join(f"{'M' if i==0 else 'L'}{X(i):.0f},{Y(v):.0f}" for i, (_, v) in enumerate(points))
    dots = "".join(f'<circle cx="{X(i):.0f}" cy="{Y(v):.0f}" r="3" fill="#2dd4bf"/>' for i, (_, v) in enumerate(points))
    peak = max(points, key=lambda p: p[1]); pi = points.index(peak)
    proj = ""
    if proj_from:
        idx = next(i for i, (y, _) in enumerate(points) if y >= proj_from)
        proj = f'<rect x="{X(idx):.0f}" y="8" width="{w-24-X(idx):.0f}" height="{h-36}" fill="#ff5a5a" opacity=".08"/><text x="{X(idx)+4:.0f}" y="22" fill="#ff5a5a" font-size="12">IMF projections →</text>'
    return (f'<svg viewBox="0 0 {w} {h}" role="img" aria-label="chart {points[0][0]}-{points[-1][0]}">'
            f'{proj}<line x1="46" y1="{Y(0):.0f}" x2="{w-24}" y2="{Y(0):.0f}" stroke="currentColor" opacity=".25"/>'
            f'<path d="{path}" fill="none" stroke="{color}" stroke-width="3"/>{dots}'
            f'<text x="{X(pi):.0f}" y="{Y(peak[1])-10:.0f}" fill="{color}" font-weight="700" font-size="15" text-anchor="middle">{peak[1]:.1f}{unit} ({peak[0]})</text>'
            f'<text x="46" y="{h-6}" fill="currentColor" opacity=".6" font-size="12">{points[0][0]}</text>'
            f'<text x="{w-60}" y="{h-6}" fill="currentColor" opacity=".6" font-size="12">{points[-1][0]}</text></svg>')

infl = svg_line(S(wb, "FP.CPI.TOTL.ZG"))
debt = svg_line([(y, v) for y, v in S(imf, "GGXWDG_NGDP") if y >= 2010], "#2dd4bf", proj_from=2026)
energy = svg_line(S(wb, "EG.IMP.CONS.ZS"), "#ff5a5a")
mae_bars = "".join(
    f'<div class="bar-row"><span>{m}</span><div class="bar" style="width:{r["mae"]/8*100:.0f}%"></div><b>{r["mae"]:.2f}pp</b></div>'
    for m, r in bt_inf.items())

SLIDES = [
 dict(k="DEC-03 · ITIDA Impact Hackathon 2026 · دخلة جامدة", t="0:00",
  h='Oil just jumped <span class="g">$10</span>. The Minister asks: <span class="r">what does it cost us?</span>',
  s="Guess the honest answer today: (a) one minute (b) one hour (c) three days of PDF archaeology. Vote — then we reveal.",
  n="قول كده: النفط طلع عشرة دولار دلوقتي حالًا، والوزير بيسأل: ده يكلّفنا كام؟ [pause ٢ ثانية] صوّتوا: دقيقة؟ ساعة؟ ولا تلات أيام بحث يدوي؟ [اسأل القاعة] الإجابة الصادقة النهارده هي التالتة. والفجوة دي هي المشكلة كلها."),
 dict(k="The stakes · real data", t="0:40",
  h='Egypt flipped from energy exporter to importer — <span class="r">the old intuition is now wrong</span>.',
  s=f"Net energy imports: −23.2% of energy use (2000) → +26.4% (2024). Fuel is 21.4% of merchandise imports (2025), food 19.1%. Shocks now hit the budget first.",
  v=energy,
  n="قول كده: مصر كانت مصدّر طاقة صافي سنة ٢٠٠٠، بقت مستورد صافي ٢٦٪ سنة ٢٠٢٤ — بيانات بنك دولي حقيقية. يعني أي حدس قديم عن أثر النفط بقى غلط. وده بالظبط ليه الذاكرة المؤسسية لازم تكون نظام، مش أشخاص."),
 dict(k="Promise", t="1:20",
  h='In 8 minutes you will be able to <span class="g">judge any forecast, price any shock, and audit any number</span>.',
  s="Story first, jargon second — interrupt me anytime. الرحلة: المشكلة ← البيانات ← المحاسبة ← السيناريو ← القرار.",
  n="قول كده: في تمن دقايق هتقدروا تحكموا على أي توقع، تسعّروا أي صدمة، وتراجعوا أي رقم لمصدره. القصة الأول، المصطلحات بعدين، وقاطعوني في أي وقت."),
 dict(k="The answer has a name", t="1:50",
  h='بوصلة القرار · <span class="g">Decision Compass</span> — it remembers, scores, and shows its math.',
  s="Institutional memory + forecast accountability + transparent scenarios. An assistant, never a black-box replacement. القرار يبقى بشريًا.",
  n="قول كده: الحل اسمه بوصلة القرار. بتتذكر، وبتقيّم التوقعات، وبتوريك حسابها. مساعد لصانع القرار، مش بديل أسود عنه."),
 dict(k="What is · analogy", t="2:20",
  h='A cockpit <span class="r">without a flight recorder</span>: every report arrives, nothing is remembered.',
  s="IMF, World Bank, banks, think tanks — AR + EN, PDF + tables. Who forecast what? Who was right? Nobody can answer in the meeting.",
  v='<div class="row"><div class="card"><b>📥 Reports flood in</b><p>تستقبل — ingestion AR/EN</p></div><div class="card"><b>🧠 Nobody remembers</b><p>لا ذاكرة — claims lost in PDFs</p></div><div class="card"><b>🎯 Nobody is scored</b><p>لا محاسبة — forecasts never graded</p></div></div>',
  n="قول كده: تخيلوا كابينة طيارة من غير صندوق أسود. تقارير بتوصل كل يوم عربي وإنجليزي، بس مين توقع إيه؟ ومين كان صح؟ محدش يعرف يجاوب في الاجتماع."),
 dict(k="Proof · we pulled the real data", t="3:00",
  h='We already hold <span class="g">25,136 real observations</span> — and found the fiscal data is missing.',
  s="1,368 WDI indicators for Egypt (2000–2025) + IMF WEO + EIA Brent. But WDI cash deficit: zero values. Central-gov debt: only 2007. Revenue/expense: end 2015. Compass flags gaps — it never fills them silently.",
  v=debt,
  n="قول كده: سحبنا فعليًا ٢٥ ألف مشاهدة حقيقية. والمفاجأة: بيانات المالية العامة في البنك الدولي ناقصة وقديمة — العجز النقدي صفر قيم، والدين آخره ٢٠٠٧. البوصلة بتعلّم على الفجوة، مش بتخترع رقم. والدين الحكومي من صندوق النقد: ٨٦٫٨٪ من الناتج ٢٠٢٥."),
 dict(k="Misconception · predict first", t="3:50",
  h='You think <span class="r">more data = accurate forecasts</span>. Predict our inflation error first.',
  s='Vote: average 1-year inflation forecast error 2008–2025 — under 2pp, 2–4pp, or over 6pp? <button class="vote" onclick="reveal(this)">Reveal</button> <span id="reveal" hidden><b class="r">Over 6pp</b> — best simple model MAE 6.12pp, bias −1.49pp. Shocks break naive forecasts; that is why accountability + intervals exist.</span>',
  v=infl,
  n="قول كده: الاعتقاد الشائع إن بيانات أكتر يعني توقع أدق. توقعوا الأول: متوسط خطأ توقع التضخم كام؟ [تصويت] الحقيقة فوق ٦ نقاط. الصدمات بتكسر التوقع الساذج — وعلشان كده المحاسبة وفترات عدم اليقين مش رفاهية."),
 dict(k="What could be · 5 loops", t="4:40",
  h='Five loops turn reports into <span class="g">auditable decisions</span>.',
  s="Ingest (Docling+Tesseract عربي) → claim store with page-level quotes → forecast-vs-actual tracker → transparent scenario engine → AR/EN 1-page brief, 3 alternatives.",
  v='<svg viewBox="0 0 760 130"><defs><marker id="a" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6" fill="#e8b34b"/></marker></defs>'
    + "".join(f'<g><rect x="{10+i*150}" y="35" width="132" height="60" rx="14" fill="none" stroke="#2dd4bf" stroke-width="2"/><text x="{76+i*150}" y="60" text-anchor="middle" fill="currentColor" font-weight="700" font-size="14">{t}</text><text x="{76+i*150}" y="82" text-anchor="middle" fill="currentColor" opacity=".65" font-size="11">{d}</text></g>'
              + (f'<line x1="{142+i*150}" y1="65" x2="{158+i*150}" y2="65" stroke="#e8b34b" stroke-width="2.5" marker-end="url(#a)"/>' if i < 4 else "")
              for i, (t, d) in enumerate([("INGEST","يستقبل"),("CLAIMS","ادعاء+مصدر"),("SCORE","يقيّم"),("SCENARIO","سيناريو"),("BRIEF","مذكرة")]))
    + '<circle r="6" fill="#e8b34b"><animateMotion dur="6s" repeatCount="indefinite" path="M76,20 L676,20"/></circle></svg>',
  n="قول كده: خمس حلقات: استيعاب، ادعاءات بمصدرها وصفحة الاقتباس، تقييم التوقعات، سيناريوهات شفافة، ومذكرة صفحة واحدة عربي وإنجليزي بتلات بدائل. تابعوا النقطة الذهبية — دي رحلة التقرير الواحد من أوله لآخره."),
 dict(k="S.T.A.R. · accountability, live", t="5:30",
  h='Every forecast gets <span class="g">graded when reality lands</span> — starting with our own.',
  s=f"Expanding-window backtest, zero lookahead (unit-tested): growth AR(1) MAE {bt_gro['ar1']['mae']:.2f}pp. Inflation errors below — published, not hidden. Institutions get the same scorecard.",
  v=mae_bars,
  n="قول كده: دي اللحظة الأساسية. كل توقع بيتصحح لما الحقيقة توصل — وبدأنا بنفسنا. اختبار رجعي من غير أي نظر للمستقبل، والأخطاء منشورة مش مخبية. نفس كشف الدرجات هيتطبق على كل مؤسسة."),
 dict(k="Chaos what-if · try it", t="6:10",
  h='Price the shock yourself — <span class="g">every coefficient is on the table</span>.',
  s=f"Illustrative coefficients until MoF calibration (labelled). Real-data cross-check: +10% EGP depreciation ≈ +{elas['slope']*10:.1f}pp inflation co-movement (R²={elas['r2']:.2f}, n=25, descriptive not causal). Oil→growth elasticity: insignificant — we refuse to invent it.",
  v='<div class="chaos"><label>Oil $/bbl <b id="ov">+10</b></label><input type="range" id="oil" min="-30" max="40" value="10">'
    '<label>Rates bp <b id="rv">+100</b></label><input type="range" id="rates" min="-200" max="400" step="25" value="100">'
    '<label>EGP depreciation % <b id="fv">10%</b></label><input type="range" id="fx" min="0" max="40" value="10">'
    '<div class="out" id="scenOut"></div></div>',
  n="قول كده: جرّبوا بنفسكم [حرّك السلايدرز]. كل معامل معلن، ومكتوب إنه توضيحي لحد المعايرة مع الوزارة. والفحص الحقيقي: انخفاض الجنيه ١٠٪ صاحبه تاريخيًا تضخم أعلى بحوالي ٢٫٨ نقطة. أما مرونة النفط للنمو فغير معنوية إحصائيًا — ومش هنخترعها."),
 dict(k="The brief · 3 alternatives, always", t="6:50",
  h='One page, Arabic first, <span class="g">three alternatives with receipts</span>.',
  s="Absorb / phase pass-through / hedge+refinance — each with evidence links, assumption box, risks. Human approves before circulation. Working demo: prototype/out/demo.html.",
  v='<div class="row"><div class="card"><b>🛡 Absorb</b><p>امتصاص — deficit carries it</p></div><div class="card"><b>🪜 Phase</b><p>تمرير تدريجي — protect the vulnerable</p></div><div class="card"><b>⚖ Hedge + refinance</b><p>تحوط وإعادة تمويل — cut rate exposure</p></div></div>',
  n="قول كده: الناتج مذكرة صفحة واحدة بالعربي أولًا، تلات بدائل دايمًا، كل بديل بأدلته وافتراضاته ومخاطره. والإنسان هو اللي يعتمد قبل ما تتحرك."),
 dict(k="Why it wins · Hormozi lens", t="7:20",
  h='Dream outcome up, effort down: <span class="g">days of archaeology → under one hour</span>.',
  s="Impact 30: MoF's stated need. Innovation 20: accountability loop, not another PDF chatbot. Technical 20: verified OSS (Docling 71.9k★, RAGFlow 95.5k★, pgvector, StatsForecast). Feasibility 15: public data only, prototype runs today. Team 15: [names/roles].",
  n="قول كده: القيمة واضحة: نتيجة أكبر بمجهود أقل — أيام بحث بقت أقل من ساعة. وكل مكوّن مفتوح المصدر ومتحقق من نجومه ورخصته النهارده، مش أرقام تقريبية."),
 dict(k="Plan · risks · honesty", t="7:50",
  h='Phase 2 MVP in one MoF unit — <span class="g">small pilot, agreed success criteria, rollback</span>.',
  s="24 months MoF reports + IMF/WB corpus, 4 track templates. Risks named: hallucinated extraction → quote-grounding + review queue; false precision → intervals; sensitive data → public only + self-host option.",
  n="قول كده: الخطة تجربة صغيرة في وحدة واحدة بمعايير نجاح متفق عليها من الأول. والمخاطر مسماة: هلوسة الاستخراج، الدقة الزائفة، حساسية البيانات — وكل واحدة ليها ضابط."),
 dict(k="Ask · new bliss · callback", t="8:20",
  h='So the answer to “what does +$10 oil cost us?” becomes: <span class="g">one minute, with receipts</span>.',
  s="Ask: select Compass for Phase 2 and one MoF pilot unit. <b>Compass remembers. Compass scores. Compass shows its math.</b> اسألونا أصعب سؤال.",
  n="قول كده: نرجع لسؤال أول دقيقة: النفط زاد عشرة دولار، يكلفنا كام؟ الإجابة بقت دقيقة واحدة بالأدلة. طلبنا: اختيار بوصلة القرار للمرحلة التانية ووحدة تجريبية واحدة. البوصلة تتذكر، تقيّم، وتُظهر حسابها. [pause] اسألونا أصعب سؤال عندكم."),
]

def main():
    slides = "".join(
        f'<section class="slide" data-t="{s["t"]}"><div class="kicker">{s["k"]} · {s["t"]}</div>'
        f'<h1>{s["h"]}</h1><p class="sub">{s["s"]}</p>{s.get("v","")}'
        f'<div class="persona" data-exec="Executive lens: decision + cost first." data-analyst="Analyst lens: method, n, and intervals in DATA_CARD.md." data-auditor="Auditor lens: every number traces to data/ rows; assumptions labelled."></div>'
        f'<aside class="notes">{s["n"]}</aside></section>' for s in SLIDES)
    overview = "".join(f'<button onclick="go({i})">{i+1}. {s["h"].replace(chr(60),"")[:70]}…</button>' for i, s in enumerate(SLIDES))
    html = TEMPLATE.replace("__SLIDES__", slides).replace("__OVERVIEW__", overview).replace("__N__", str(len(SLIDES)))
    Path("presentation.html").write_text(html, encoding="utf-8")
    print("presentation.html", len(html), "bytes,", len(SLIDES), "slides")

TEMPLATE = r"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>بوصلة القرار — Decision Compass | DEC-03</title>
<style>
:root{--k:0;--bg:#0b0e14;--fg:#f2f4f8;--mut:#9aa7bd;--gold:#e8b34b;--teal:#2dd4bf;--red:#ff5a5a;--card:#141a26;--line:#26314a}
body.light{--bg:#f6f5f0;--fg:#161a24;--mut:#4b5568;--card:#fff;--line:#d8d2c4}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font-family:system-ui,"Segoe UI",Tahoma,sans-serif;overflow:hidden;transition:background .3s,color .3s}
#bar{position:fixed;top:0;left:0;height:4px;background:var(--gold);z-index:9;transition:width .3s}
.slide{position:absolute;inset:0;display:none;flex-direction:column;justify-content:center;padding:6vh 8vw;gap:2vh;overflow:auto}
.slide.on{display:flex}h1{font-size:clamp(28px,4.6vw,58px);line-height:1.18;margin:0;max-width:24ch}
.g{color:var(--gold)}.t{color:var(--teal)}.r{color:var(--red)}
.sub{font-size:clamp(16px,1.9vw,23px);color:var(--mut);max-width:68ch;line-height:1.55;margin:0}
.kicker{letter-spacing:.16em;text-transform:uppercase;color:var(--teal);font-weight:700;font-size:13px}
.row{display:flex;gap:16px;flex-wrap:wrap}.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;flex:1 1 220px}
.card b{font-size:20px;display:block;margin-bottom:8px}.card p{color:var(--mut);margin:0}
svg{max-width:820px;width:100%;height:auto;color:var(--mut)}
.bar-row{display:grid;grid-template-columns:110px 1fr 80px;gap:12px;align-items:center;max-width:760px;margin:8px 0;color:var(--mut)}
.bar{height:22px;background:linear-gradient(90deg,var(--teal),var(--gold),var(--red));border-radius:6px;min-width:8px}
.chaos{max-width:640px}.chaos label{color:var(--mut);display:block;margin-top:12px}
input[type=range]{width:100%;accent-color:var(--gold)}.out{font-size:clamp(28px,3.6vw,46px);font-weight:800;color:var(--gold);margin-top:14px}
.vote{background:var(--gold);border:0;border-radius:10px;padding:8px 16px;font-weight:800;cursor:pointer}
.persona{color:var(--teal);font-size:15px}
#hud{position:fixed;bottom:12px;left:0;right:0;display:flex;justify-content:space-between;gap:10px;padding:0 18px;color:var(--mut);font-size:12.5px;z-index:9;flex-wrap:wrap}
#hud button{background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:5px 10px;cursor:pointer}
.notes{display:none;position:fixed;left:4vw;right:4vw;bottom:52px;background:var(--card);border:1px solid var(--gold);border-radius:14px;padding:16px 20px;font-size:19px;line-height:1.75;direction:rtl;text-align:right;z-index:10}
body.notes-on .slide.on .notes{display:block}
#overview{display:none;position:fixed;inset:4vh 4vw;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:24px;z-index:20;overflow:auto}
#overview.on{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;align-content:start}
#overview button{text-align:left;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:12px;padding:14px;cursor:pointer;line-height:1.45}
canvas#inkcv{position:fixed;inset:0;pointer-events:none;z-index:30}
body.focus #hud .hidefocus{display:none}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style></head><body>
<div id="bar"></div><main id="deck">__SLIDES__</main>
<div id="overview">__OVERVIEW__</div><canvas id="inkcv"></canvas>
<div id="hud"><span class="hidefocus">←/→/Space · N notes (مصري) · D theme · G overview · L laser · A ink · C clear · P focus · F fullscreen</span>
<span><button onclick="lens('exec')">Executive</button> <button onclick="lens('analyst')">Analyst</button> <button onclick="lens('auditor')">Auditor</button></span>
<span id="pos"></span></div>
<script>
let i=0;const S=[...document.querySelectorAll('.slide')];
function go(n){i=Math.max(0,Math.min(S.length-1,n));S.forEach((s,j)=>s.classList.toggle('on',j===i));
 document.getElementById('bar').style.width=((i+1)/S.length*100)+'%';
 document.getElementById('pos').textContent=(i+1)+' / '+S.length+' · '+S[i].dataset.t;
 document.getElementById('overview').classList.remove('on');}
function reveal(b){document.getElementById('reveal').hidden=false;b.remove()}
function lens(k){document.querySelectorAll('.persona').forEach(p=>p.textContent=p.dataset[k])}
lens('exec');go(Math.max(0,(parseInt(location.hash.slice(1))||1)-1));
let laser=false,ink=false,drawing=false;const cv=document.getElementById('inkcv'),cx=cv.getContext('2d');
function size(){cv.width=innerWidth;cv.height=innerHeight}size();addEventListener('resize',size);
addEventListener('mousemove',e=>{if(laser){cx.fillStyle='rgba(255,60,60,.9)';cx.beginPath();cx.arc(e.clientX,e.clientY,6,0,7);cx.fill();
 setTimeout(()=>cx.clearRect(e.clientX-8,e.clientY-8,16,16),350)}
 if(ink&&drawing){cx.strokeStyle='#e8b34b';cx.lineWidth=3;cx.lineTo(e.clientX,e.clientY);cx.stroke()}});
addEventListener('mousedown',e=>{if(ink){drawing=true;cx.beginPath();cx.moveTo(e.clientX,e.clientY)}});
addEventListener('mouseup',()=>drawing=false);
addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key===' ')go(i+1);else if(e.key==='ArrowLeft')go(i-1);
 else if(e.key==='Home')go(0);else if(e.key==='End')go(S.length-1);
 else if(e.key.toLowerCase()==='n')document.body.classList.toggle('notes-on');
 else if(e.key.toLowerCase()==='d')document.body.classList.toggle('light');
 else if(e.key.toLowerCase()==='g')document.getElementById('overview').classList.toggle('on');
 else if(e.key.toLowerCase()==='l')laser=!laser;
 else if(e.key.toLowerCase()==='a')ink=!ink;
 else if(e.key.toLowerCase()==='c')cx.clearRect(0,0,cv.width,cv.height);
 else if(e.key.toLowerCase()==='p')document.body.classList.toggle('focus');
 else if(e.key.toLowerCase()==='f')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
});
function scen(){const o=+oil.value,r=+rates.value,f=+fx.value;
 ov.textContent=(o>=0?'+':'')+o;rv.textContent=(r>=0?'+':'')+r;fv.textContent=f+'%';
 const total=.25*o/10+.45*r/100+2.85*f/10;
 scenOut.textContent=(total>=0?'+':'')+total.toFixed(2)+' pp of GDP (illustrative)';}
const oil=document.getElementById('oil'),rates=document.getElementById('rates'),fx=document.getElementById('fx');
if(oil){[oil,rates,fx].forEach(el=>el.oninput=scen);scen()}
</script></body></html>
"""

if __name__ == "__main__":
    main()
