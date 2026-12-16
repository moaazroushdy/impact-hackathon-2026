/* الإيجار السكني في خريطة الأسعار: حاسبة بمواصفات الوحدة، ثم ما يغيّر الإيجار، ثم الإيجار في كل مكان. كل رقم من E.rentEstimate وE.rentFactors */
window.MuqayyimPages = window.MuqayyimPages || {};
window.MuqayyimPages.rent = function (ctx) {
'use strict';
const { E, S, $, esc, n0, sig3, pct, fdate, fmonth, pill, seg, newValuation, DEF, FORM0 } = ctx;
const R = { house: false, area: '', fur: '', fin: '', elev: '', floor: '', comp: null, kit: 0, maid: 0, gym: 0, garden: 0, first: 0, pool: 0 };
const num = x => n0(sig3(x)), areaOf = () => R.area === '' ? (R.house ? 300 : 120) : R.area;
const M = () => E.RENTM[R.house ? 'house' : 'apt'], adsN = n => n === 1 ? 'إعلان واحد' : n === 2 ? 'إعلانان' : n % 100 >= 3 && n % 100 <= 10 ? `${n0(n)} إعلانات` : `${n0(n)} إعلانًا`;
const place = () => S.map.rplace || '', placeRow = id => E.rentPlaces(id).find(p => p.ar === place());
const calc = cityId => E.rentEstimate({ cityId, place: place(), house: R.house, area: areaOf(), fur: R.fur, fin: R.fin, elev: R.elev, floor: R.floor, comp: R.comp, first: R.first, kit: R.kit, maid: R.maid, gym: R.gym, garden: R.garden, pool: R.pool });
const has = k => !!M().coef[k];

/* ---- أماكن لها إيجارات: للفلتر أعلى الشاشة */
const placeOpts = cityId => E.rentPlaces(cityId).map(p => [p.ar, `${p.ar} (${adsN(p.n)})`]);

const sel = (id, label, opts, cur) => `<div class="field"><label for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option value="${o[0]}"${o[0] === cur ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
const chk = (id, label) => `<div class="field check"><input id="${id}" type="checkbox"${R[id.slice(2)] ? ' checked' : ''}><label for="${id}">${label}</label></div>`;

function resultHTML(cityId) {
  const r = calc(cityId);
  if (!r.ok) { const a = E.rentAvg().find(x => x.cityId === cityId && x.place === place()); return `<div class="rout"><p class="muted">لا يمكن حساب الإيجار</p><p><b>${esc(r.reason)}</b></p>${a ? `<p>متوسط منشور لشقة هناك: <b>${n0(a.monthly)}</b> جنيه.</p>` : ''}</div>`; }
  const t = r.test, li = (a, b, c) => `<li${c ? ` class="${c}"` : ''}><span>${a}</span><b>${b}</b></li>`;
  return `<div class="rout"><p class="muted small">الإيجار الشهري المتوقع للوحدة كلها</p><p class="rbig" id="rq-value">${num(r.monthly)} <small>جنيه في الشهر</small></p><p class="small muted">النطاق المعتاد: ${num(r.low)} إلى ${num(r.high)} جنيه.</p>
    <h3 class="h3">كيف حُسب؟</h3><ol class="steps" id="rq-steps">${li(`${esc(r.baseLabel.replace(', في', '، في'))} <small class="muted">(من ${adsN(r.n)})</small>`, num(r.base))}${r.steps.map(s => li(`${esc(s.label)} <small class="muted">(من ${adsN(s.n)})</small>`, pct(s.pct))).join('')}${li('الإيجار الشهري', num(r.monthly), 'sum')}</ol>
    ${r.notes.length ? `<ul class="rnotes">${r.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <p class="note">المصدر: <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.src)}</a>، ${fmonth(r.month)}. إيجارات معروضة وليست عقودًا. جرّبناه على ${n0(t.n)} إعلان لم يرها: نصفها فرقه أقل من ${Math.round(t.med * 100)}%.</p></div>`;
}
function calcHTML(city) {
  const pr = placeRow(city.id), comp = R.comp == null ? !!(pr && pr.comp) : !!R.comp;
  return `<section class="panel" id="rent-calc-panel"><div class="phead"><h2>احسب إيجار وحدة بمواصفاتها</h2><span class="sub">في ${esc(place() || city.ar)}. غيّر أي خانة، والرقم يتغيّر أمامك.</span></div>
    <div class="rq"><form class="form f3" id="rent-form" novalidate>
      ${sel('q-house', 'نوع الوحدة', [['', 'شقة أو دوبلكس'], ['1', 'فيلا أو تاون هاوس']], R.house ? '1' : '')}
      <div class="field"><label for="q-area">المساحة (م²)</label><input id="q-area" type="number" min="20" max="3000" inputmode="numeric" value="${esc(areaOf())}"></div>
      ${sel('q-fin', 'التشطيب', [['', 'عادي أو سوبر لوكس'], ['ultra', 'فاخر (ألترا سوبر لوكس)']], R.fin)}
      ${sel('q-fur', 'الفرش', [['', 'غير مفروشة']].concat(has('partly') ? [['partly', 'نصف مفروشة']] : [], [['yes', 'مفروشة بالكامل']]), R.fur)}
      ${R.house ? '' : sel('q-elev', 'الأسانسير', [['', 'غير محدد'], ['yes', 'يوجد أسانسير'], ['no', 'لا يوجد أسانسير']], R.elev) + `<div class="field"><label for="q-floor">الدور (0 = أرضي)</label><input id="q-floor" type="number" min="0" max="80" inputmode="numeric" value="${esc(R.floor)}"></div>`}
      <div class="field wide rchecks"><span class="flabel">في الوحدة</span><div><div class="field check"><input id="q-comp" type="checkbox"${comp ? ' checked' : ''}><label for="q-comp">داخل كمبوند</label></div>${[['kit', 'مطبخ مجهّز بالأجهزة'], ['maid', 'غرفة خدمة'], ['garden', 'حديقة خاصة'], ['gym', 'جيم مشترك'], ['pool', 'حمام سباحة خاص'], ['first', 'أول سكن']].filter(x => has(x[0])).map(x => chk('q-' + x[0], x[1])).join('')}</div></div>
      <p class="note wide rmiss"><b>لا يدخلان في الرقم:</b> عمر العقار، لأن إعلانات الإيجار لا تذكره. والقرب من المترو والمرافق، لأن الإعلان يذكر الحي لا العنوان. <a href="#rent-why" data-why>التفاصيل</a></p>
    </form><div id="rent-out" aria-live="polite">${resultHTML(city.id)}</div></div>
    <div class="actions" style="margin-top:14px"><button type="button" class="btn" id="rent-val">أكمل تقييم هذا العقار</button></div></section>`;
}

/* ---- ما يغيّر الإيجار: مقاس وله أثر، ومقاس بلا أثر واضح، وغير مذكور في الإعلانات */
const NEAR = ['metro', 'hosp', 'mall', 'school'];
function whyHTML() {
  const F = E.rentFactors(R.house), used = F.filter(x => x.used).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)), off = F.filter(x => !x.used && !NEAR.includes(x.key)), near = F.filter(x => NEAR.includes(x.key)), ne = M().noElevBy && M().noElevBy.high;
  const all = spots(), lo = all[all.length - 1], hi = all[0], g = Math.pow(1.1, M().coef.area) - 1, tr = (a, b, c) => `<tr><td data-l="الصفة">${a}</td><td data-l="أثرها" class="n">${b}</td><td data-l="محسوب من" class="n">${c}</td></tr>`, head = t => `<tr class="ghead"><th colspan="3" scope="rowgroup">${t}</th></tr>`, no = '<span class="muted">لا فرق واضح</span>';
  return `<section class="panel" id="rent-why"><div class="phead"><h2>ما الذي يغيّر الإيجار؟</h2><span class="sub">${R.house ? 'للفيلات والتاون هاوس' : 'للشقق'}. كل نسبة هي الفرق بين وحدتين متشابهتين في باقي الصفات.</span></div>
    <table class="tbl"><thead><tr><th scope="col">الصفة</th><th scope="col" class="n">أثرها على الإيجار</th><th scope="col" class="n">محسوب من</th></tr></thead>
    <tbody>${head('<b>تدخل في الحساب</b>')}${hi && lo ? tr(`<b>المكان</b> <span class="what">الوحدة نفسها في ${esc(lo.ar)} وفي ${esc(hi.ar)}</span>`, `<span class="nb">من ${num(lo.v)} إلى ${num(hi.v)}</span>`, adsN(M().n)) : ''}${tr('<b>المساحة</b> <span class="what">كل زيادة 10% في المساحة</span>', pct(g), adsN(M().n))}${used.map(x => tr(`<b>${esc(x.ar)}</b>`, pct(x.pct), adsN(x.n)) + (x.key === 'noElev' && ne ? tr('<b>بلا أسانسير في الدور الثالث أو أعلى</b> <span class="what">العدد قليل، فالنسبة تقريبية</span>', pct(ne.pct), adsN(ne.n)) : '')).join('')}</tbody>
    <tbody>${head('<b>قسناها ولم يظهر لها فرق واضح، فلا تدخل في الحساب</b>')}${off.map(x => tr(esc(x.key === 'high' ? 'الدور المرتفع وحده' : x.ar), no, adsN(x.n))).join('')}</tbody>
    <tbody>${head('<b>لا تكفي البيانات لحسابها</b>')}${near.length ? tr('القرب من المترو والمستشفى والمول والمدرسة <span class="what">الإعلان يذكر الحي لا العنوان، فالمسافة ليست دقيقة. ما يميّز الحي كله داخل في إيجار المكان.</span>', '<span class="muted">غير محسوب</span>', 'لا يوجد') : ''}${tr('عمر العقار وحالة المبنى <span class="what">إعلانات الإيجار لا تذكرهما. نحتاج عقود إيجار مسجّلة ومعها سنة البناء.</span>', '<span class="muted">غير محسوب</span>', 'لا يوجد')}</tbody></table>
    <p class="note">النسب محسوبة من ${n0(E.RENTM.apt.n + E.RENTM.house.n)} إعلان إيجار في ${fmonth(E.RENTM.month)}، من <a href="${esc(E.RENTM.url)}" target="_blank" rel="noopener noreferrer">${esc(E.RENTM.src)}</a>. عندما تتوفر عقود مسجّلة كافية للمكان، <a href="#sources/rents">أضفها</a> لتحل محلها.</p></section>`;
}

/* ---- الوحدة نفسها في كل مكان: هكذا يظهر فرق المكان الشعبي والراقي */
function spots(cityIds) {
  const L = [], area = R.house ? 300 : 120;
  for (const id of cityIds || E.rentCities()) for (const p of E.rentPlaces(id)) { if (!p[R.house ? 'house' : 'apt']) continue; const r = E.rentEstimate({ cityId: id, place: p.ar, house: R.house, area }); if (r.ok) L.push({ ar: p.ar, cityId: id, n: r.n, v: r.monthly, comp: r.comp }); }
  return L.sort((a, b) => b.v - a.v);
}
function spotsHTML(ids, title) {
  const L = spots(ids), max = L.length ? L[0].v : 1; if (!L.length) return '';
  return `<section class="panel" id="m-rent"><div class="phead"><h2>الإيجار حسب المكان ${title}</h2><span class="sub">الوحدة نفسها في كل مكان: ${R.house ? 'فيلا أو تاون هاوس 300' : 'شقة 120'} م² غير مفروشة، بتشطيب عادي. بالجنيه في الشهر، من الأغلى إلى الأرخص.</span></div>
    <table class="tbl ptab" id="rent-spots"><thead><tr><th scope="col">المكان</th><th scope="col">الإيجار في الشهر</th><th scope="col" class="n">محسوب من</th></tr></thead><tbody>${L.map(x => `<tr class="${x.ar === place() ? 'on' : ''}"><th scope="row"><button type="button" class="plink" data-rp="${esc(x.ar)}" data-rc="${x.cityId}"><bdi>${esc(x.ar)}</bdi></button>${x.comp ? ' <small class="cmp">كمبوند</small>' : ''}</th><td data-l="الإيجار في الشهر" class="rentbar"><b>${num(x.v)}</b><i aria-hidden="true" style="--w:${(x.v / max).toFixed(3)}"></i></td><td data-l="محسوب من" class="n">${adsN(x.n)}</td></tr>`).join('')}</tbody></table></section>`;
}
// بلا مدينة مختارة: صف لكل مدينة، من أرخص مكان فيها إلى أغلاه
function citiesHTML(ids, title) {
  const rows = (ids || E.rentCities()).map(id => ({ id, L: spots([id]) })).filter(x => x.L.length).sort((a, b) => b.L[0].v - a.L[0].v), at = x => `<b>${num(x.v)}</b><small><bdi>${esc(x.ar)}</bdi></small>`;
  return `<section class="panel" id="m-rent"><div class="phead"><h2>فرق الإيجار داخل كل مدينة ${title}</h2><span class="sub">الوحدة نفسها في كل مكان: ${R.house ? 'فيلا أو تاون هاوس 300' : 'شقة 120'} م² غير مفروشة، بتشطيب عادي. بالجنيه في الشهر. اضغط على المدينة لترى كل أماكنها وتحسب إيجار وحدتك.</span></div>
    <table class="tbl ptab" id="rent-cities"><thead><tr><th scope="col">المدينة</th><th scope="col">أرخص مكان</th><th scope="col">أغلى مكان</th><th scope="col" class="n">الأماكن</th></tr></thead><tbody>${rows.map(({ id, L }) => `<tr><th scope="row"><button type="button" class="plink" data-rc="${id}">${esc(E.D[id].ar)}</button></th>${L.length > 1 ? `<td><span>${at(L[L.length - 1])}</span></td><td><span>${at(L[0])}</span></td>` : `<td colspan="2"><span>${at(L[0])}</span></td>`}<td class="n">${L.length}</td></tr>`).join('')}</tbody></table>
    <p class="note">المصدر: <a href="${esc(E.RENTM.url)}" target="_blank" rel="noopener noreferrer">${esc(E.RENTM.src)}</a>، ${fmonth(E.RENTM.month)}. إيجارات معروضة وليست عقودًا.</p></section>`;
}
const avgHTML = A => !A.length ? '' : `<section class="panel" id="rent-avgs"><div class="phead"><h2>متوسط إيجار الشقة في باقي أحياء القاهرة</h2><span class="sub">ليس لها إعلانات كافية عندنا، فنعرض الرقم المنشور كما هو. المصدر لا يذكر المساحة ولا التشطيب: <a href="${esc(A[0].url)}" target="_blank" rel="noopener noreferrer">${esc(A[0].src)}</a>، ${fdate(A[0].date)}.</span></div><ul class="rentlist">${A.map(x => `<li><span>${esc(x.place)}</span><b>${n0(x.monthly)}</b></li>`).join('')}</ul></section>`;
const WHO = `<details class="panel fold" id="rent-who"><summary><h2>من يحدد أن المكان شعبي أو راقي؟</h2></summary><ul class="mhow">
  <li><b>في مُقيِّم:</b> لا أحد يكتب الدرجة باليد. لكل مكان إيجاره من إعلاناته هو، فيظهر الفرق بين مكانين في المحافظة نفسها من الأرقام.</li>
  <li><b>رسميًا، للإيجار القديم:</b> قانون 164 لسنة 2025 يشكّل لجانًا في كل محافظة تقسّم المناطق إلى متميزة ومتوسطة واقتصادية، حسب الموقع ومستوى البناء ومساحة الوحدات والمرافق والخدمات. <a href="https://www.cairomubasher.com/258982" target="_blank" rel="noopener noreferrer">المعايير</a>، و<a href="https://www.dostor.org/5398861" target="_blank" rel="noopener noreferrer">قرار القاهرة 978 لسنة 2026</a>.</li>
  <li><b>للضريبة العقارية:</b> لجان الحصر والتقدير في <a href="https://manshurat.org/node/63714" target="_blank" rel="noopener noreferrer">قانون 196 لسنة 2008</a>.</li>
  <li><b>للربط لاحقًا:</b> عند توفر قوائم هذه اللجان للجهة، تُضاف درجة كل منطقة بجوار إيجارها.</li></ul></details>`;

function html(s) {
  const ids = s.city ? [s.city.id] : s.gov ? s.cities.map(c => c.id) : null, ok = id => E.rentCities().includes(id), A = E.rentAvg().filter(x => (s.city ? x.cityId === s.city.id : !s.gov || E.D[x.cityId].gov === s.gov.id) && !E.rentPlaces(x.cityId).some(p => p.ar === x.place));
  if (ids && !ids.some(ok)) return `<div class="empty" id="m-norent"><h2>لا توجد إيجارات كافية في ${esc(s.city ? s.city.ar : s.gov.ar)}</h2><p>لا نقدّر الإيجار كنسبة من سعر البيع. أضف عقود إيجار مسجّلة ليُحسب منها.</p><div class="actions" style="margin-top:14px"><a class="btn" href="#sources/rents">أضف عقود إيجار</a></div></div>`;
  return (s.city ? calcHTML(s.city) + spotsHTML(ids, 'في ' + esc(s.city.ar)) : citiesHTML(ids, s.gov ? 'في ' + esc(s.gov.ar) : '')) + avgHTML(A) + whyHTML() + WHO;
}
function wire(root, s, again) {
  const f = $('#rent-form', root);
  const read = () => { const g = id => $('#q-' + id, root); R.area = g('area').value; R.fin = g('fin').value; R.fur = g('fur').value; if (g('elev')) { R.elev = g('elev').value; R.floor = g('floor').value; } const pr = placeRow(s.city.id), c = g('comp').checked; R.comp = c === !!(pr && pr.comp) ? null : c ? 1 : 0; ['kit', 'maid', 'garden', 'gym', 'pool', 'first'].forEach(k => { R[k] = g(k) && g(k).checked ? 1 : 0; }); };
  if (f) {
    f.addEventListener('submit', ev => ev.preventDefault());
    f.addEventListener('input', ev => { if (ev.target.id === 'q-house') return; read(); $('#rent-out', root).innerHTML = resultHTML(s.city.id); });
    f.addEventListener('change', ev => { if (ev.target.id !== 'q-house') return; read(); R.house = ev.target.value === '1'; R.area = ''; R.fur = R.fur === 'partly' ? '' : R.fur; again('#q-house'); });
    $('[data-why]', f).addEventListener('click', ev => { ev.preventDefault(); $('#rent-why', root).scrollIntoView({ block: 'start' }); });
    $('#rent-val', root).addEventListener('click', () => {
      const z = (s.city.zones || E.cities.find(c => c.id === s.city.id).zones || []).find(x => x.ar === place() || x.name === place()), pr = placeRow(s.city.id), comp = R.comp == null ? !!(pr && pr.comp) : !!R.comp; newValuation();
      Object.assign(S.form, { gov: s.gov.id, districtId: s.city.id, pocketId: z ? z.id : null, units: +areaOf() || DEF.residential.units, f: Object.assign({}, DEF.residential.f, { usage: R.house ? 3 : 0, comp: comp ? 1 : 0, finish: R.fin ? 3 : 2 }), doc: Object.assign({}, FORM0().doc, { floor: R.house ? '' : R.floor }), rent: { place: z ? '' : place(), fur: R.fur, elev: R.house ? '' : R.elev, first: R.first, kit: R.kit, maid: R.maid, gym: R.gym, garden: R.garden, pool: R.pool } });
      location.hash = 'valuation';
    });
  }
  const t = $('#m-rent', root); if (t) t.addEventListener('click', ev => { const b = ev.target.closest('[data-rc]'); if (!b) return; S.map.gov = E.D[b.dataset.rc].gov; S.map.city = b.dataset.rc; S.map.rplace = b.dataset.rp || ''; R.comp = null; again('#q-area'); const p = $('#rent-calc-panel', root); if (p) p.scrollIntoView({ block: 'start' }); });
}
return { html, wire, placeOpts, reset: () => { S.map.rplace = ''; R.comp = null; } };
};
