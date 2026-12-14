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
async function predict() {
  $("predictBtn").disabled = true; $("err").textContent = "";
  try {
    const body = {city: $("city").value, ptype: $("ptype").value,
      area: +$("area").value, bed: +$("bed").value, bath: +$("bath").value,
      finish: $("finish").value, completion: $("completion").value};
    const r = await api("/predict", {method: "POST",
      headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
    const maxShap = Math.max(...r.shap_top_factors.map(f => Math.abs(f.shap_log)), .01);
    $("resultCard").innerHTML = `
      <h2>القيمة السوقية الاسترشادية — ${r.city} • ${r.ptype} • ${r.area} م²</h2>
      <div class="big">${fmt(r.value_egp)} ج.م</div>
      <div class="kpis">
        <div class="kpi"><span>سعر المتر نقدي مكافئ</span><b>${fmt(r.ppm_cash)} ج.م</b></div>
        <div class="kpi"><span>فترة 80%</span><b>${fmt(r.interval_80_egp[0])} – ${fmt(r.interval_80_egp[1])}</b></div>
        <div class="kpi"><span>درجة الثقة / الأدلة</span><b>${r.confidence_grade} • n=${r.pool_n}</b></div>
        <div class="kpi"><span>إيجار استرشادي/شهر</span><b>${fmt(r.rental.monthly_egp)} ج.م</b></div>
      </div>
      <p class="mut">المزج: نموذج ${fmt(r.blend.model_ppm)} ج.م/م² + وسيط مقارنات
      ${fmt(r.blend.comparables_median_ppm)} ج.م/م² (${r.blend.weights}).
      اختيار المقارنات: ${r.comparables_solver}. ${r.rental.note}</p>
      <h3>أهم العوامل (SHAP)</h3>
      ${r.shap_top_factors.map(f => `<div class="factor"><span>${f.feature}</span>
        <span class="${f.shap_log >= 0 ? "up" : "down"}">${f.shap_log >= 0 ? "▲ يرفع" : "▼ يخفض"} ${Math.abs(f.shap_log)}</span></div>
        <div class="bar"><i style="width:${100 * Math.abs(f.shap_log) / maxShap}%"></i></div>`).join("")}
      <h3>المقارنات الحقيقية المختارة بـ OR-Tools</h3>
      <div class="scroll"><table><tr><th>المصدر</th><th>المكان</th><th>م²</th>
      <th>قائمة/م²</th><th>تقسيط</th><th>نقدي/م²</th><th>تاريخ</th></tr>
      ${r.comparables.map(c => `<tr><td>${c.portal}</td><td>${c.city} / ${c.compound}</td>
        <td>${fmt(c.area)}</td><td>${fmt(c.ppm_list)}</td>
        <td>${c.years ? c.years + " سنة" : "كاش"}</td>
        <td>${fmt(c.ppm_cash)}</td><td>${c.scraped}</td></tr>`).join("")}</table></div>
      <p class="mut">${r.disclaimer}</p>`;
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
