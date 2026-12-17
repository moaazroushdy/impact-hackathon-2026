const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString("en-US");
async function api(path, opts) {
  const r = await fetch(path, opts);
  if (!r.ok) throw new Error((await r.text()).slice(0, 220));
  return r.json();
}
function fill(id, vals, sel) {
  $(id).innerHTML = vals.map(v =>
    `<option ${v === sel ? "selected" : ""}>${v}</option>`).join("");
}
async function init() {
  try {
    const h = await api("/health");
    $("health").textContent =
      `الخادم يعمل • ${h.usable_listings} إعلانًا • MedAPE ${h.holdout_MedAPE_pct}%`;
    const m = await api("/meta");
    fill("city", m.cities, "New Cairo"); fill("ptype", m.types, "Apartment");
    fill("finish", m.finishes, "Fully Finished");
    fill("completion", m.completions, "Ready");
    window._meta=m;
    const applyCity=()=>{const c=m.by_city[$("city").value]||{};
      fill("district", c.districts||m.districts, "Other");
      fill("compound", c.compounds||m.compounds, "Other");
      fill("developer", c.developers||m.developers, "Other"); liveQuality();};
    applyCity(); $("city").addEventListener("change",applyCity);
    const s = await api("/stats"); drawHist(s.ppm_cash_histogram);
    $("metrics").textContent =
      `دقة النموذج على Holdout حقيقي (n=${s.metrics.holdout_n}): ` +
      `MedAPE ${s.metrics.MedAPE_pct}% • داخل ±15%: ${s.metrics.within_15_pct}% • ` +
      `داخل ±25%: ${s.metrics.within_25_pct}%. أسعار عرض، ليست أسعار بيع فعلية.`;
    $("cityTable").innerHTML =
      "<tr><th>المدينة</th><th>n</th><th>وسيط قائمة/م²</th>" +
      "<th>وسيط نقدي/م²</th><th>نسبة التقسيط</th></tr>" +
      s.cities.map(c => `<tr><td>${c.city}</td><td>${c.n}</td>` +
        `<td>${fmt(c.median_list_ppm)}</td><td>${fmt(c.median_cash_ppm)}</td>` +
        `<td>${c.installment_share_pct}%</td></tr>`).join("");
    loadDrivers(); loadValidation();
    const demo=new URLSearchParams(location.search).get("demo");
    const presets={
      "luxury-north-coast":{city:"North Coast",ptype:"Villa",area:650,bed:6,bath:6,
        finish:"Super Lux",locationType:"Compound",view:"Beachfront",seaRow:1,
        corner:true,distinctive:true,privatePool:true,privateGarden:true,
        gardenArea:300,landArea:1000,orientation:"Bahari",balconyCount:3,
        maidRoom:true,driverRoom:true,amenities:"Premium",parking:3,
        years:8,down:10,deliveryPay:10,maintDeposit:8},
      "luxury-new-capital":{city:"New Capital",ptype:"Villa",area:500,bed:5,bath:5,
        finish:"Fully Finished",locationType:"Compound",view:"Park",corner:true,
        privatePool:true,gardenArea:200,landArea:750,orientation:"Bahari",
        balconyCount:2,amenities:"Premium",parking:2,years:10,down:5,
        deliveryPay:10,maintDeposit:8},
      "corner-apartment":{city:"New Cairo",ptype:"Apartment",area:180,bed:3,bath:2,
        locationType:"Compound",view:"Garden",corner:true,orientation:"Bahari",
        floor:3,totalFloors:6,elevator:"Yes",balconyCount:2,balconyArea:12,
        parking:1,years:6,down:15,deliveryPay:10,maintDeposit:8}};
    if(presets[demo]){const pr=presets[demo];
      Object.entries(pr).forEach(([id,v])=>{const el=$(id);if(!el)return;
        if(el.type==="checkbox")el.checked=!!v;else el.value=v;});}
    liveQuality();
    await predict();
    if (new URLSearchParams(location.search).get("demo") === "optimize") {
      await optimize();
      document.getElementById("optCard").scrollIntoView();
    }
  } catch (e) { $("health").textContent = "تعذر الاتصال: " + e.message; }
}
function drawHist(hist) {
  const c = $("hist"), x = c.getContext("2d");
  const max = Math.max(...hist.map(h => h.count));
  x.clearRect(0, 0, c.width, c.height);
  x.font = "13px system-ui"; x.textAlign = "center";
  const w = c.width / hist.length;
  hist.forEach((h, i) => {
    const bh = (c.height - 55) * h.count / max;
    x.fillStyle = "#c9a227";
    x.fillRect(i * w + 10, c.height - 35 - bh, w - 20, bh);
    x.fillStyle = "#f5f1e8"; x.fillText(h.count, i * w + w / 2, c.height - 42 - bh);
    x.fillStyle = "#a7a29a";
    x.fillText((h.from_ppm / 1000) + "k", i * w + w / 2, c.height - 14);
  });
}

const FEATURE_AR={city:"المدينة",ptype:"نوع العقار",area:"المساحة",bed:"الغرف",
bath:"الحمّامات",finish:"التشطيب",completion:"جاهز/تحت الإنشاء",
district_g:"الحي",compound_g:"الكمبوند",developer_g:"المطوّر",
furnished:"مفروش",seller:"البائع",installment_years:"سنوات التقسيط",
down_payment_pct:"المقدم %",months_to_delivery:"شهور حتى التسليم",
lat:"الموقع",lon:"الموقع",ppm_list:"سعر القائمة"};
const featureAr=f=>FEATURE_AR[f]||f.replace(/_te$|_g$/,"").replaceAll("_"," ");
function liveQuality(){
  const opt=[["district","Other",12],["compound","Other",18],["developer","Other",7],
    ["furnished","Unknown",3],["seller","Unknown",7]];
  let got=62; // required fields weight share of the backend score
  opt.forEach(([id,neutral,w])=>{ if($(id).value!==neutral) got+=w; });
  if($("delivery").value) got+=7;
  if($("latlon").value.includes(",")) got+=7;
  if(+$("years").value===0||$("down").value) got+=12;
  const score=Math.min(100,Math.round(got/1.35));
  $("qualityScore").textContent=score+"%";
  $("qualityBar").style.width=score+"%";
  $("qualityHint").textContent = $("compound").value==="Other"
    ? "أهم إضافة دلوقتي: اختر الكمبوند — بدونه النطاق أوسع بكتير."
    : score>=85 ? "بيانات قوية: التقدير في أضيق نطاق متاح."
    : "كل ما تملا اختياري، النطاق يضيق والثقة تعلى.";
}
["district","compound","developer","furnished","seller","delivery","latlon","years","down"]
  .forEach(id=>document.addEventListener("change",e=>{if(e.target.id===id)liveQuality();}));

async function predict() {
  $("predictBtn").disabled = true; $("err").textContent = "";
  $("resultCard").innerHTML = '<h2>جارٍ حساب القيمة والدليل…</h2><div class="skeleton" role="status" aria-label="جارٍ التحميل"></div>';
  try {
    const body = {city: $("city").value, ptype: $("ptype").value,
      area: +$("area").value, bed: +$("bed").value, bath: +$("bath").value,
      finish: $("finish").value, completion: $("completion").value,
      district: $("district").value, compound: $("compound").value,
      developer: $("developer").value, furnished: $("furnished").value,
      seller: $("seller").value, installment_years: +$("years").value,
      down_payment_pct: $("down").value ? +$("down").value : null,
      delivery: $("delivery").value,
      location_type: $("locationType").value, view: $("view").value,
      floor: $("floor").value ? +$("floor").value : null,
      garden_area: +$("gardenArea").value,
      land_area: $("landArea").value ? +$("landArea").value : null,
      corner: $("corner").checked, distinctive: $("distinctive").checked,
      private_pool: $("privatePool").checked,
      private_garden: $("privateGarden").checked,
      roof_terrace: $("roofTerrace").checked, basement: $("basement").checked,
      maid_room: $("maidRoom").checked, driver_room: $("driverRoom").checked,
      main_road: $("mainRoad").checked,
      orientation: $("orientation").value,
      balcony_count: +$("balconyCount").value,
      balcony_area: +$("balconyArea").value,
      total_floors: $("totalFloors").value ? +$("totalFloors").value : null,
      elevator: $("elevator").value,
      building_age_years: $("buildingAge").value ? +$("buildingAge").value : null,
      maintenance: $("maintenance").value, legal_status: $("legalStatus").value,
      amenities: $("amenities").value,
      proximity_services: $("proxServices").value,
      proximity_transport: $("proxTransport").value,
      noise_level: $("noiseLevel").value,
      street_width_m: $("streetWidth").value ? +$("streetWidth").value : null,
      parking_spaces: +$("parking").value,
      sea_row: $("seaRow").value ? +$("seaRow").value : null,
      distance_sea_m: $("distanceSea").value ? +$("distanceSea").value : null,
      land_share: $("landShare").value, storage: $("storage").checked,
      delivery_payment_pct: +$("deliveryPay").value,
      maintenance_deposit_pct: +$("maintDeposit").value,
      installment_interest_pct: +$("instInterest").value,
      payments_per_year: +$("payFreq").value,
      utilities: $("utilities").value, facade: $("facade").value,
      layout_efficiency: $("layoutEff").value,
      ceiling_height_m: $("ceilingH").value ? +$("ceilingH").value : null,
      brokerage_pct: +$("brokeragePct").value,
      registration_pct: +$("registrationPct").value,
      annual_maintenance_egp: +$("annualMaint").value,
      lat: $("latlon").value ? +$("latlon").value.split(",")[0] : null,
      lon: $("latlon").value ? +$("latlon").value.split(",")[1] : null};
    const r = await api("/predict", {method: "POST",
      headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
    const maxShap = Math.max(...r.shap_top_factors.map(f => Math.abs(f.shap_log)), .01);
    const q=r.input_quality, ex=r.explanation;
    const lo=r.interval_80_egp[0], hi=r.interval_80_egp[1];
    const pos=Math.min(96,Math.max(4,100*(r.value_egp-lo)/(hi-lo)));
    $("resultCard").innerHTML = `
      <div class="pricelabel">💰 سعر عقارك دلوقتي — ${r.city} • ${r.ptype} • ${r.area} م²</div>
      <div class="big" id="bigValue" aria-live="polite">0 ج.م</div>
      <div class="mut">تقدير استرشادي بسعر نقدي مكافئ (كاش)، مش سعر تقسيط اسمي.</div>
      <div class="rangebar" role="img" aria-label="نطاق السعر المتوقع">
        <i style="inset-inline-start:${pos}%"></i></div>
      <div class="factor"><span>${fmt(lo)} ج.م</span>
        <span>النطاق المتوقع بثقة 80%</span><span>${fmt(hi)} ج.م</span></div>
      <div class="kpis">
        <div class="kpi"><span>سعر المتر نقدي</span><b>${fmt(r.ppm_cash)} ج.م</b></div>
        <div class="kpi"><span>درجة الثقة ${r.confidence_grade}</span>
          <b style="font-size:15px;line-height:1.6">${r.confidence.meaning_ar}</b></div>
        <div class="kpi"><span>اكتمال بياناتك</span><b>${q.score_pct}%</b></div>
        <div class="kpi"><span>عقارات مشابهة قارنّا بيها</span><b>8 من ${r.pool_n}</b></div>
      </div>
      <h3>🧮 ${ex.headline_ar}</h3>
      <div class="formula">${ex.formula_ar}</div>
      ${ex.steps_ar.map(t=>`<p class="step">${t}</p>`).join("")}
      <p class="mut">${ex.accuracy_ar}</p>
      <h3>📋 البيانات اللي استخدمناها واللي ناقصة</h3>
      <p class="step">✅ عندنا: ${q.provided.map(x=>x.label_ar).join("، ")}</p>
      ${q.missing.length?`<p class="step">⚠️ ناقص وبيوسّع النطاق:</p>
        ${q.missing.map(x=>`<p class="step missing">• <b>${x.label_ar}</b>
          (تأثير ${x.impact_ar}) — ${x.effect_ar}</p>`).join("")}`
        :`<p class="step">🎉 مفيش بيانات ناقصة مؤثرة.</p>`}
      <p class="mut">${q.verdict_ar}</p>
      <h3>أهم العوامل اللي حرّكت السعر</h3>
      ${r.shap_top_factors.map(f => `<div class="factor"><span>${featureAr(f.feature)}</span>
        <span class="${f.shap_log >= 0 ? "up" : "down"}">${f.shap_log >= 0 ? "▲ يرفع" : "▼ يخفض"}</span></div>
        <div class="bar"><i style="width:${100 * Math.abs(f.shap_log) / maxShap}%"></i></div>`).join("")}
      <h3>🏷️ الشريحة والعلاوات</h3>
      <p class="step">الشريحة: <b>${r.segment_ar}</b> • سعر متر أساسي
      ${fmt(r.premium.base_ppm)} ج.م × معامل تميّز ${r.premium.multiplier}
      ${r.premium.extras_egp?`+ إضافي ${fmt(r.premium.extras_egp)} ج.م`:""}</p>
      ${r.premium.adjustments.length?r.premium.adjustments.map(a=>
        `<div class="factor"><span>${a.label_ar}</span>
        <span class="${a.pct>=0?"up":"down"}">${a.pct>0?"+":""}${a.pct}%</span></div>`).join("")
        :'<p class="mut">لا علاوات مميزة مُدخلة (ناصية/فيو/بحري/دور…).</p>'}
      <p class="mut">${r.premium.note_ar}</p>
      ${r.warnings_ar.map(w=>`<p class="step missing">⚠️ ${w}</p>`).join("")}
      <h3>💳 كاش ولا تقسيط؟ الفرق بالأرقام</h3>
      ${r.payment.mode==="cash"
        ? `<p class="step">كاش: <b>${fmt(r.payment.cash_equivalent_egp)} ج.م</b>.
           املى سنوات التقسيط والمقدم فوق عشان تشوف السعر الاسمي بالتقسيط وفرقه عن الكاش.</p>`
        : `<div class="scroll"><table>
           <tr><th>البند</th><th>اسمي</th><th>قيمة حاضرة</th></tr>
           <tr><td>المقدم ${r.payment.down_payment.pct}%</td>
           <td>${fmt(r.payment.down_payment.egp)}</td><td>${fmt(r.payment.down_payment.pv_egp)}</td></tr>
           <tr><td>دفعة الاستلام ${r.payment.delivery_payment.pct}% (شهر ${r.payment.delivery_payment.at_month})</td>
           <td>${fmt(r.payment.delivery_payment.egp)}</td><td>${fmt(r.payment.delivery_payment.pv_egp)}</td></tr>
           <tr><td>أقساط ${r.payment.installments.years} سنة × ${fmt(r.payment.installments.monthly_egp)}/شهر
           ${r.payment.installments.annual_interest_pct?`(فائدة ${r.payment.installments.annual_interest_pct}% = ${fmt(r.payment.installments.interest_total_egp)})`:""}</td>
           <td>${fmt(r.payment.installments.total_egp)}</td><td>${fmt(r.payment.installments.pv_egp)}</td></tr>
           <tr><td>وديعة صيانة ${r.payment.maintenance_deposit.pct}% (فوق السعر)</td>
           <td>${fmt(r.payment.maintenance_deposit.egp)}</td><td>${fmt(r.payment.maintenance_deposit.pv_egp)}</td></tr>
           <tr><td><b>إجمالي اسمي بالتقسيط</b></td><td><b>${fmt(r.payment.nominal_total_egp)}</b></td>
           <td><b>${fmt(r.payment.cash_equivalent_egp)} كاش مكافئ</b></td></tr></table></div>
           <p class="step">فرق التقسيط عن الكاش: <b>${fmt(r.payment.financing_premium_egp)} ج.م
           (${r.payment.financing_premium_pct}%)</b> — دي تكلفة التمويل/الانتظار.
           إجمالي ما ستدفعه مع وديعة الصيانة: ${fmt(r.payment.total_outlay_with_maintenance_egp)} ج.م اسمياً.</p>
           <p class="mut">${r.payment.note_ar}</p>`}
      <h3>🧾 التكلفة الكاملة للامتلاك وفحص السلامة</h3>
      <p class="step">سعر كاش ${fmt(r.acquisition.cash_price_egp)} + عمولة
      ${fmt(r.acquisition.brokerage_egp)} + تسجيل ${fmt(r.acquisition.registration_egp)}
      = <b>${fmt(r.acquisition.total_cash_to_own_egp)} ج.م</b> للامتلاك.
      ${r.acquisition.annual_maintenance_egp?`صيانة سنوية ${fmt(r.acquisition.annual_maintenance_egp)} (قيمتها الحاضرة 10 سنين ${fmt(r.acquisition.annual_maintenance_pv_10y_egp)}).`:""}</p>
      <p class="mut">${r.acquisition.note_ar}</p>
      <p class="step">فحص سلامة: مترك ${fmt(r.sanity.subject_ppm)} مقابل وسيط العينة
      ${fmt(r.sanity.pool_median_ppm)} (${r.sanity.vs_median_pct>0?"+":""}${r.sanity.vs_median_pct}%،
      مئوي ${r.sanity.percentile}) — ${r.sanity.verdict_ar}.</p>
      <p class="step">نموذج وحده: ${fmt(r.model_only_value_egp)} • مقارنات وحدها:
      ${fmt(r.comparables_only_value_egp)} • المعتمد دمجهما: ${fmt(r.value_egp)}.</p>
      <h3>🤝 سيناريوهات تفاوض (طلب مقابل إغلاق)</h3>
      <p class="step">${r.negotiation_scenarios.map(x=>
        `خصم ${x.discount_pct}% = ${fmt(x.price_egp)}`).join(" • ")}</p>
      ${r.sensitivity.length?`<h3>🎚️ حساسية: لو اتغير عامل واحد؟</h3>
      ${r.sensitivity.map(x=>`<div class="factor"><span>${x.label_ar}</span>
      <span class="${x.delta_egp>=0?"up":"down"}">${x.delta_egp>0?"+":""}${fmt(x.delta_egp)} ج.م</span></div>`).join("")}`:""}
      <h3>العقارات الحقيقية اللي قارنّا بيها</h3>
      <div class="scroll"><table><tr><th>المصدر</th><th>المكان</th><th>م²</th>
      <th>قائمة/م²</th><th>تقسيط</th><th>نقدي/م²</th><th>تاريخ</th></tr>
      ${r.comparables.map(c => `<tr><td>${c.portal}</td><td>${c.city} / ${c.compound}</td>
        <td>${fmt(c.area)}</td><td>${fmt(c.ppm_list)}</td>
        <td>${c.years ? c.years + " سنة" : "كاش"}</td>
        <td>${fmt(c.ppm_cash)}</td><td>${c.scraped}</td></tr>`).join("")}</table></div>
      <p class="mut">إيجار استرشادي ${fmt(r.rental.monthly_egp)} ج.م/شهر
      (افتراض عائد 5.5%). ${r.disclaimer}</p>
      <p class="mut">🔮 سعر المستقبل والمحاكاة تحت — ثانوي، الأهم سعر دلوقتي فوق.</p>`;
    renderForecast(r.forecast_5y); countUp(r.value_egp);
  } catch (e) { $("err").textContent = e.message; }
  $("predictBtn").disabled = false;
}
async function optimize() {
  $("optBtn").disabled = true; $("err2").textContent = "";
  try {
    const body = {budget_egp: +$("budget").value, max_units: +$("units").value,
      min_total_area: +$("minArea").value, max_per_city: +$("perCity").value};
    const r = await api("/optimize", {method: "POST",
      headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
    $("optCard").style.display = "block";
    if (!r.selected.length) {
      $("optCard").innerHTML =
        `<h2>المحفظة المثلى</h2><p class="mut">لا حل ممكن: ${r.reason || r.status}</p>`;
    } else {
      $("optCard").innerHTML = `
      <h2>🎯 المحفظة المثلى — ${r.solver} (${r.status})</h2>
      <div class="kpis">
        <div class="kpi"><span>التكلفة النقدية</span><b>${fmt(r.total_cost_egp)} ج.م</b></div>
        <div class="kpi"><span>القيمة العادلة التقديرية</span><b>${fmt(r.total_fair_value_egp)} ج.م</b></div>
        <div class="kpi"><span>صعود تقديري</span><b>${fmt(r.total_upside_egp)} (${r.upside_pct}%)</b></div>
        <div class="kpi"><span>المساحة الكلية</span><b>${fmt(r.total_area_sqm)} م²</b></div>
      </div>
      <div class="scroll"><table><tr><th>الوحدة</th><th>م²</th><th>نقدي/م²</th>
      <th>عادل/م²</th><th>الصعود</th></tr>
      ${r.selected.map(c => `<tr><td>${c.city} / ${c.compound} (${c.ptype})</td>
        <td>${fmt(c.area)}</td><td>${fmt(c.ppm_cash)}</td><td>${fmt(c.fair_ppm)}</td>
        <td class="up">${fmt(c.upside_egp)} ج.م</td></tr>`).join("")}</table></div>
      <p class="mut">${r.note}</p>`;
    }
  } catch (e) { $("err2").textContent = e.message; }
  $("optBtn").disabled = false;
}
$("predictBtn").onclick = predict;
$("optBtn").onclick = optimize;
init();

function renderForecast(f){
  if(!f) return;
  const el=$("forecastCard"); el.style.display="block";
  const names={conservative:"متحفظ",base:"أساسي",upside:"صاعد"};
  el.innerHTML=`<h2>🔮 سعر المستقبل: سيناريوهات لا وعود (${f.city})</h2>
  <p class="mut">قيمة اليوم ${fmt(f.value_now_egp)} ج.م. النمو الاسمي لازم يتقارن
  بالتضخم (${f.inflation_assumption_pct}% افتراض): عمود «حقيقي» هو القوة الشرائية.</p>
  <div class="scroll"><table><tr><th>السيناريو</th><th>نمو سنوي</th>
  <th>بعد سنة</th><th>بعد 3 سنوات</th><th>بعد 5 سنوات (اسمي / حقيقي)</th></tr>
  ${Object.entries(f.scenarios).map(([k,s])=>`<tr><td>${names[k]}<br>
    <span class="mut">${s.label}</span></td>
    <td>${s.annual_growth_pct.low}–${s.annual_growth_pct.high}%</td>
    <td>${fmt(s.years[0].base_egp)}</td><td>${fmt(s.years[2].base_egp)}</td>
    <td><b>${fmt(s.years[4].base_egp)}</b><br><span class="mut">
    ${fmt(s.years[4].low_egp)} – ${fmt(s.years[4].high_egp)}<br>
    حقيقي: ${fmt(s.years[4].base_real_egp)}</span></td>
    </tr>`).join("")}
  </table></div><p class="mut">${f.disclaimer}</p>`;
}
async function loadDrivers(){
  try{const d=await api("/drivers");
    $("drivers").innerHTML=d.egypt_value_drivers.map(x=>
      `<p><b style="color:var(--txt)">${x.driver}</b> — ${x.effect}<br>${x.detail}</p>`).join("")
      +`<p>المصادر: ${d.sources.join(" • ")}</p>`;
  }catch(e){$("drivers").textContent=e.message;}
}
async function loadValidation(){
  try{const v=await api("/validation");
    const row=(n,x)=>`<tr><td>${n}</td><td>${x.train_n}→${x.test_n}</td>
      <td>${x.MedAPE_pct}%</td><td>${x.within_15_pct}%</td><td>${x.within_25_pct}%</td></tr>`;
    $("validation").innerHTML=`<div class="scroll"><table>
      <tr><th>طريقة التحقق</th><th>تدريب→اختبار</th><th>MedAPE</th><th>±15%</th><th>±25%</th></tr>
      ${row("Holdout عشوائي",v.random_holdout)}
      ${row("كمبوندات لم يرها النموذج",v.group_compound_holdout)}
      ${row("مدينة كاملة محجوبة",v.unseen_city_holdout)}
      ${row("تقسيم زمني (ضعيف: لقطة شهرين)",v.time_split)}
      </table></div><p>${v.compared_against}</p><p>${v.note}</p>
      <p>${v.time_split.warning}</p>`;
  }catch(e){$("validation").textContent=e.message;}
}

function countUp(target){
  const el=$("bigValue"); if(!el) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){
    el.textContent=fmt(target)+" ج.م"; return;}
  const t0=performance.now(), dur=900;
  (function tick(now){const p=Math.min(1,(now-t0)/dur);
    el.textContent=fmt(target*(1-Math.pow(1-p,3)))+" ج.م";
    if(p<1) requestAnimationFrame(tick);})(t0);
}

/* --- Monte Carlo simulation: animated progress + streaming paths --- */
async function simulate(){
  const btn=$("simBtn"); btn.disabled=true; $("err3").textContent="";
  const speed=parseFloat($("simSpeed").value);
  const body={value_egp:+$("simValue").value,years:+$("simYears").value,
    runs:+$("simRuns").value,growth_mean:+$("simGrowth").value/100,
    volatility:+$("simVol").value/100,inflation:+$("simInfl").value/100,
    egp_shock_prob:+$("simShockP").value/100,egp_shock_pct:+$("simShock").value/100,
    supply_pressure:+$("simSupply").value/100,notes:$("simNotes").value};
  const stages=["تجهيز الافتراضات والبيانات…","تشغيل مسارات مونت كارلو…",
    "حساب المئويات واحتمال هزيمة التضخم…","رسم النتائج…"];
  try{
    $("simStage").textContent=stages[0];
    const r=await api("/simulate",{method:"POST",
      headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const totalMs=3600/speed, t0=performance.now();
    const paths=r.sample_paths, years=r.years;
    const all=[r.value_now_egp,...paths.flat()];
    const min=Math.min(...all)*0.95, max=Math.max(...all)*1.03;
    await new Promise(done=>{
      (function frame(now){
        const p=Math.min(1,(now-t0)/totalMs);
        $("simBar").style.width=(p*100)+"%";
        $("simCount").textContent=fmt(Math.round(r.runs*p));
        $("simStage").textContent=stages[Math.min(3,Math.floor(p*4))]+
          " "+Math.round(p*100)+"%";
        drawSim(paths,r,p,min,max,years);
        if(p<1) requestAnimationFrame(frame); else done();
      })(t0);
    });
    $("simStage").textContent="اكتملت المحاكاة ✅ "+fmt(r.runs)+" مسار";
    $("simResult").innerHTML=
      `<div class="scroll"><table><tr><th>السنة</th><th>متشائم P10</th>
       <th>وسيط P50</th><th>متفائل P90</th><th>حقيقي P50</th>
       <th>احتمال هزيمة التضخم</th></tr>
       ${r.bands.map(b=>`<tr><td>${b.year}</td><td>${fmt(b.p10_egp)}</td>
       <td><b>${fmt(b.p50_egp)}</b></td><td>${fmt(b.p90_egp)}</td>
       <td>${fmt(b.p50_real_egp)}</td><td>${b.prob_beat_inflation_pct}%</td></tr>`).join("")}
       </table></div>
       ${r.user_notes?`<p class="mut">ملاحظاتك: ${r.user_notes}</p>`:""}
       <p class="mut">${r.note}</p>`;
  }catch(e){$("err3").textContent=e.message;}
  btn.disabled=false;
}
function drawSim(paths,r,p,min,max,years){
  const c=$("simChart"),x=c.getContext("2d");
  x.clearRect(0,0,c.width,c.height);
  const X=yr=>60+(c.width-90)*(yr/years), Y=v=>c.height-35-(c.height-70)*(v-min)/(max-min);
  x.strokeStyle="#2b2b38";x.fillStyle="#a7a29a";x.font="12px system-ui";
  for(let yr=0;yr<=years;yr++){x.beginPath();x.moveTo(X(yr),15);
    x.lineTo(X(yr),c.height-35);x.stroke();x.fillText("سنة "+yr,X(yr)-14,c.height-14);}
  const shown=Math.max(1,Math.floor(paths.length*p));
  paths.slice(0,shown).forEach((path,i)=>{
    x.beginPath();x.strokeStyle=i%7?"#e8c76655":"#4ade8088";x.lineWidth=1;
    x.moveTo(X(0),Y(r.value_now_egp));
    path.forEach((v,yr)=>x.lineTo(X(yr+1),Y(v)));x.stroke();});
  x.beginPath();x.strokeStyle="#e8c766";x.lineWidth=3;
  x.moveTo(X(0),Y(r.value_now_egp));
  r.bands.forEach(b=>x.lineTo(X(b.year),Y(b.p50_egp)));x.stroke();
}
document.getElementById("simBtn").onclick=simulate;
if(new URLSearchParams(location.search).get("demo")==="simulate"){
  setTimeout(()=>{document.getElementById("simCard").scrollIntoView();simulate();},1200);
}

// ---- LLM description box: Arabic text -> structured params -> form
const FIELD_ID = {city:"city",ptype:"ptype",area:"area",bed:"bed",
  bath:"bath",finish:"finish",completion:"completion",
  district:"district",compound:"compound",developer:"developer",
  furnished:"furnished",seller:"seller",installment_years:"years",
  down_payment_pct:"down",delivery:"delivery",
  location_type:"locationType",view:"view",floor:"floor",
  garden_area:"gardenArea",land_area:"landArea",corner:"corner",
  distinctive:"distinctive",private_pool:"privatePool",
  private_garden:"privateGarden",roof_terrace:"roofTerrace",
  basement:"basement",maid_room:"maidRoom",driver_room:"driverRoom",
  main_road:"mainRoad",orientation:"orientation",
  balcony_count:"balconyCount",elevator:"elevator",
  legal_status:"legalStatus",sea_row:"seaRow",
  parking_spaces:"parking",storage:"storage"};
async function describeFlow() {
  const text = $("describeText").value.trim();
  if (text.length < 3) { $("describeOut").textContent =
    "اكتب وصف العقار الأول."; return; }
  $("describeBtn").disabled = true;
  $("describeOut").textContent = "جارٍ فهم الوصف…";
  try {
    const r = await api("/describe", {method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({text, value_now:true})});
    const p = r.parsed;
    for (const [field, id] of Object.entries(FIELD_ID)) {
      if (!(field in p.params) || !$(id)) continue;
      if ($(id).type === "checkbox") $(id).checked = !!p.params[field];
      else $(id).value = p.params[field];
    }
    if ($("city")) $("city").dispatchEvent(new Event("change"));
    const understood = Object.entries(p.params)
      .map(([k,v]) => `${k}: ${v} (${Math.round(100*(p.confidence[k]||0))}%)`)
      .join(" • ");
    $("describeOut").innerHTML =
      `<p class="step">✅ فهمنا (${p.source}): ${understood}</p>` +
      (p.questions_ar.length
        ? `<p class="step missing">❓ عشان نضيّق النطاق: ` +
          p.questions_ar.join(" ") + `</p>` : "") +
      (r.explanation ? `<p class="step">🧠 ${r.explanation.text_ar}</p>` : "");
    if (p.ready_to_value) await predict();
    else $("describeOut").innerHTML +=
      `<p class="step missing">⚠️ ناقص ${p.missing_required.join("، ")} — ` +
      `كمّل الوصف أو املأ الخانات تحت.</p>`;
  } catch (e) { $("describeOut").textContent = e.message; }
  $("describeBtn").disabled = false;
}
$("describeBtn").onclick = describeFlow;
