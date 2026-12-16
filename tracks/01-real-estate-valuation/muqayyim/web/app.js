/* مُقيِّم — واجهة المستخدم. كل نص متغيّر يمر عبر esc() قبل دخوله إلى HTML. */
(function () {
'use strict';
const E0 = Muqayyim.createEngine(), ADS_LS = 'muqayyim.ads';   // E0: الإعلانات المرفقة مع المنصة
let up = null; try { up = JSON.parse(localStorage.getItem(ADS_LS) || 'null'); } catch (e) { /* التخزين المحلي غير متاح */ }
let E = E0; if (up && Array.isArray(up.rows) && up.rows.length) { try { E = Muqayyim.createEngine({ data: Object.assign({}, E0.DATA, up) }); } catch (e) { up = null; } } else up = null;
const PREV = up ? E0 : null;   // بعد رفع إعلانات شهر جديد تبقى الإعلانات السابقة متاحة كسعر قديم
/* الصفة بدل تسجيل الدخول في النموذج الأولي: لكل صفة شاشاتها. وصفحات الإدخال والقرار لا تُفتح لغير صاحبها */
const ROLES = {
  appraiser: { ar: 'المقيّم', pages: ['valuation', 'decisions', 'price-map'] },
  committee: { ar: 'اللجنة', pages: ['decisions', 'sources', 'price-map', 'accuracy'] },
  admin: { ar: 'مسؤول النظام', pages: ['sources', 'decisions', 'accuracy', 'api'] }
};
const OWNED = { valuation: ['appraiser'], sources: ['admin', 'committee'] };
const ROLE_LS = 'muqayyim.role', USER = () => ROLES[S.role].ar + ' (حساب تجريبي)';
const EXT = window.MuqayyimExternal || null;
const METHODS = window.MuqayyimMethods || null;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const n0 = x => nf.format(Math.round(x));
const sig3 = x => { if (!isFinite(x) || !x) return 0; const p = Math.pow(10, Math.floor(Math.log10(Math.abs(x))) - 2); return Math.round(x / p) * p; };
const trim = x => String(+x.toFixed(2));
const short = x => { const v = sig3(x); return v >= 1e9 ? trim(v / 1e9) + ' مليار' : v >= 1e6 ? trim(v / 1e6) + ' مليون' : n0(v); };
const money = x => short(x) + ' جنيه';
const pct = (x, d) => { const s = Math.abs(x * 100).toFixed(d == null ? 1 : d); return +s === 0 ? '<span class="ltr">0%</span>' : `<span class="ltr">${x >= 0 ? '+' : '−'}${s}%</span>`; };
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const fdate = s => { const p = String(s).slice(0, 10).split('-'); return `${+p[2]} ${MONTHS[+p[1] - 1]} ${p[0]}`; };
const fmonth = s => { const p = s.split('-'); return `${MONTHS[+p[1] - 1]} ${p[0]}`; };
const ftime = iso => { const d = new Date(iso); return fdate(iso) + '، ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const ICON = { ok: `<svg ${SVG}><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>`, warn: `<svg ${SVG}><path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>`, bad: `<svg ${SVG}><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.3v.1"/></svg>` };
const PILL_ICON = { high: 'ok', ok: 'ok', medium: 'warn', warning: 'warn', serious: 'warn', low: 'bad', critical: 'bad' };
const pill = (cls, text) => `<span class="pill ${cls}">${ICON[PILL_ICON[cls]]}${text}</span>`;
const seg = (name, opts, cur) => `<div class="seg" role="group" data-seg="${name}">${opts.map(o => `<button type="button" data-v="${o[0]}" aria-pressed="${o[0] === cur}">${o[1]}</button>`).join('')}</div>`;
const EV = t => E.TYPES[t].real ? 'real' : 'sim';
const TYPE_OPTS = Object.keys(E.TYPES).map(k => [k, `<i class="evd ${EV(k)}" aria-hidden="true"></i>${E.TYPES[k].ar}`]);
const isLand = v => v.evidence === 'official';   // الأراضي: أسعار طرح رسمية منشورة
const evTag = (ev, extra) => `<span class="ev ${ev === 'official' ? 'real' : ev}">${ev === 'real' || ev === 'official' ? 'بيانات فعلية' : 'بيانات تجريبية'}${extra ? ' · ' + extra : ''}</span>`;
const EV_KEY = '<span class="evkey"><span><i class="evd real" aria-hidden="true"></i>بيانات فعلية</span><span><i class="evd sim" aria-hidden="true"></i>بيانات تجريبية</span></span>';
const RS = E.real.stats, DS = E.DATA.meta;
const Z5 = (E.real.zones.find(z => z.name === 'The 5th Settlement') || {}).id || null;
const FORM0 = () => ({ type: 'residential', gov: 'القاهرة', districtId: 'rnc', pocketId: Z5, street: '', doc: {}, units: 150, f: Object.assign({}, DEF.residential.f) });
const KIND_OPTS = [['sale', 'بيع'], ['rent', 'إيجار']];

/* ---------- حالة الصفحة ---------- */
const DEF = {
  residential: { units: 150, f: { usage: 0, bed: 3, bath: 2, finish: 2, completion: 1, comp: 0 } },
  commercial: { units: 90, f: { usage: 1, floor: 3, finish: 1, front: 0, age: 6 } },
  industrial: { units: 3000, f: { usage: 0, built: 1600, age: 8, power: 1 } },
  hotel: { units: 150, f: { usage: 1, age: 12, nile: 0, adr: '', occ: '' } },
  land: { units: 1000, f: { usage: 1 } }
};
const S = { role: 'appraiser', calc: { open: false, sub: '' },
  form: FORM0(), review: null,   // review: رقم قرار عليه اعتراض نصحّح بياناته
  result: null, formErrors: null, decision: null,
  req: { id: null, docs: {}, inspect: null },   // الطلب المفتوح: مستنداته ومعاينته
  map: { type: 'residential', kind: 'sale', cls: 'apt', gov: '', city: '', place: '' },
  pm: '', dirty: false, dmode: 'keep', focus: null, resultDoc: null, refSnap: null, refOpen: null, more: innerWidth > 760, test: { text: '', out: null, sample: false },
  api: { i: 2, out: null }, parsed: null, parsedBy: '', adText: ''
};
try { const x = localStorage.getItem(ROLE_LS); if (ROLES[x]) S.role = x; } catch (e) { /* التخزين المحلي غير متاح */ }
const LS = 'muqayyim.v2';
try { const saved = JSON.parse(localStorage.getItem(LS) || 'null');
const okRow = (x, nums) => x && E.D[x.cityId] && E.UNIT_CLS[x.cls] && nums.every(k => x[k] > 0);
if (saved && Array.isArray(saved.contracts)) E.state.contracts = saved.contracts.filter(x => okRow(x, ['units', 'monthly']));
if (saved && Array.isArray(saved.monthly)) E.state.monthly = saved.monthly.filter(x => okRow(x, ['med', 'n']) && /^20\d\d-\d\d$/.test(x.month));
if (saved && Array.isArray(saved.materials)) saved.materials.forEach(m => { if (m && m.p && m.month) E.addMaterials({ month: m.month, source: m.src, url: m.url, by: m.by, prices: m.p, confirm: true }); });
if (saved && typeof saved.known === 'string') S.test.text = saved.known.slice(0, 200000);
if (saved && Array.isArray(saved.decisions)) saved.decisions.slice().reverse().forEach(d => { if (E.D[d.districtId] && E.TYPES[d.type]) E.addDecision(Object.assign({}, d, { user: true })); });
if (saved && Array.isArray(saved.requests)) saved.requests.slice().reverse().forEach(q => { if (q && /^T\d+$/.test(q.id) && E.D[q.districtId] && E.TYPES[q.type] && Array.isArray(q.log)) E.saveRequest(Object.assign({}, q, { user: true })); });
if (saved && Array.isArray(saved.removed)) saved.removed.forEach(r => { if (r && /^T\d+$/.test(r.id)) E.removeRequest(r.id, r.by, r); });
E.adoptDecisions();
if (saved && Array.isArray(saved.refs)) saved.refs.slice(0, 3000).filter(r => r && typeof r.key === 'string').sort((a, b) => a.key.includes('@') - b.key.includes('@')).forEach(r => {   // الحالي أولًا ثم الأسعار السابقة
   
    if (!r || typeof r.key !== 'string') return; if (r.key === 'far') r.key = 'far:rnc'; const now = E.refAt(r.key); if (!now) return;   // «far» مفتاح قديم لمصر كلها
    // حفظ قديم بلا اسم من أدخل الرقم: يرجع «ينتظر الاعتماد» ولا يُعتمد تلقائيًا
    if (r.user !== false) { if (!E.setRef(r.key, Object.assign({}, r, { enteredBy: r.enteredBy || 'غير مسجّل', confirm: true })).ok) return; } else if (now.value !== r.value || now.date !== r.date) return;
    if (r.approvedBy) E.approveRef(r.key, { by: r.approvedBy, at: r.approvedAt, trust: true });
  }); } catch (e) { /* التخزين المحلي غير متاح: نكمل بدونه */ }
const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify({ decisions: E.state.decisions.filter(d => d.user), requests: E.state.requests.filter(q => q.user), removed: E.state.removed, contracts: E.state.contracts, monthly: E.state.monthly, materials: E.state.materials, known: S.test.text, refs: E.refRows(true).filter(r => r.user || r.status === 'approved').map(r => ({ key: r.key, value: r.value, source: r.source, url: r.url, date: r.date, basis: r.basis, hint: r.cityId ? r.hint : undefined, proof: r.proof, enteredBy: r.enteredBy, user: r.user, approvedBy: r.by, approvedAt: r.approvedAt })) })); } catch (e) { /* لا شيء */ } };

/* ---------- نموذج Claude داخل الصفحة (اختياري): استخراج الإعلانات وتحليل صور المعاينة ---------- */
const AI = { sample: null, images: false };
if (window.claude && typeof window.claude.use === 'function') {
  window.claude.use('sample').then(async s => { if (!s) return; AI.sample = s; try { const l = await s.limits(); AI.images = !!(l && l.images); } catch (e) { /* بلا صور */ } aiHints(); }).catch(() => {});
}
function aiHints() {
  $$('[data-ai="text"]').forEach(b => { b.hidden = !AI.sample; });
}
async function askJson(prompt, o) { const r = await AI.sample(prompt, Object.assign({ modelTier: 'quick' }, o || {})); const m = String(r && r.text || '').match(/\{[\s\S]*\}/); if (!m) throw new Error('no-json'); return JSON.parse(m[0]); }

/* ---------- تلميح وإشعار ---------- */
const tipEl = $('#tip'), toastEl = $('#toast'); let toastT;
function showTip(html, ev) { tipEl.innerHTML = html; tipEl.hidden = false; const r = tipEl.getBoundingClientRect(); let x = ev.clientX + 14, y = ev.clientY + 14; if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14; tipEl.style.left = Math.max(8, x) + 'px'; tipEl.style.top = Math.max(8, y) + 'px'; }
const hideTip = () => { tipEl.hidden = true; };
function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, 3600); }

/* ==================== تقييم عقار ==================== */
const sel = (id, label, opts, cur) => `<div class="field" data-f="${id}"><label for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(cur) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
const inp = (id, label, val, attrs) => `<div class="field" data-f="${id}"><label for="${id}">${label}</label><input id="${id}" type="number" value="${esc(val == null ? '' : val)}" ${attrs || ''}></div>`;
const chk = (id, label, on) => `<div class="field check"><input id="${id}" type="checkbox"${on ? ' checked' : ''}><label for="${id}">${label}</label></div>`;
const idx = arr => arr.map((v, i) => [i, v]);
const SAMPLE_DOC = () => ({ year: '2006', cond: 'average' });
const VIEWS = ['شارع رئيسي', 'شارع جانبي', 'حديقة أو مساحة خضراء', 'النيل', 'البحر', 'داخلية'];
function formHTML() {
  const F = S.form, f = F.f, t = F.type, real = E.TYPES[t].real, land = t === 'land', all = land ? E.landCities : real ? E.cities : E.districts, govs = Array.from(new Set(all.map(d => d.gov)));
  const d = E.D[F.districtId], gov = d.gov, ds = all.filter(x => x.gov === gov), doc = F.doc || (F.doc = {});
  const loc = sel('f-gov', 'المحافظة', govs.map(g => [g, g]), gov) + (land
    ? sel('f-district', 'المدينة', ds.map(c => [c.id, `${c.ar} (${c.n === 1 ? 'سعر واحد' : c.n === 2 ? 'سعران' : c.n < 11 ? c.n + ' أسعار' : c.n + ' سعرًا'})`]), F.districtId)
    : real
    ? sel('f-district', 'المدينة', ds.map(c => [c.id, `${c.ar} (${c.n} إعلانًا)`]), F.districtId) + sel('f-sector', 'المجمّع أو الحي', [['', 'غير محدد']].concat(d.zones.map(z => [z.id, `${z.ar} (${z.byCity[d.id]})`]), E.extraPlaces(d.id).map(x => ['p:' + x, `${x} (سعر منشور فقط)`])), F.pocketId || '')
    : sel('f-district', 'المنطقة', ds.map(x => [x.id, x.ar]), F.districtId) + sel('f-sector', 'القطاع داخل المنطقة', [['', 'غير محدد (مركز المنطقة)']].concat(d.pockets.map(p => [p.id, p.ar])), F._xy ? '' : (F.pocketId || '')))
    + `<div class="field" data-f="f-street"><label for="f-street">الشارع</label><input id="f-street" type="text" value="${esc(F.street)}" maxlength="120" placeholder="مثال: شارع التسعين الشمالي"></div>`;
  // الأساسي ظاهر دائمًا، وما يحسّن الدقة داخل قسم مطوي يلخّص قيمه الحالية
  let spec = '', more = '', now = [];
  if (t === 'residential') {
    spec = sel('f-usage', 'نوع الوحدة', idx(E.USAGE[t]), f.usage) + inp('f-units', 'المساحة (م²)', F.units, 'min="20" step="1" inputmode="numeric"') + inp('f-bed', 'غرف النوم', f.bed, 'min="0" max="12" inputmode="numeric"') + inp('f-bath', 'الحمّامات', f.bath, 'min="0" max="12" inputmode="numeric"');
    more = sel('f-finish', 'مستوى التشطيب', [[-1, 'غير محدد']].concat(idx(E.FINISH)), f.finish) + sel('f-completion', 'حالة التسليم', idx(E.COMPLETION), f.completion) + chk('f-comp', 'داخل كمبوند', f.comp);
    now = [+f.finish >= 0 ? E.FINISH[+f.finish] : 'تشطيب غير محدد', +f.completion ? E.COMPLETION[+f.completion] : 'تسليم غير محدد', +f.comp ? 'داخل كمبوند' : 'خارج كمبوند'];
  } else if (t === 'commercial') {
    spec = sel('f-usage', 'نوع الاستخدام', idx(E.USAGE[t]), f.usage) + inp('f-units', 'المساحة (م²)', F.units, 'min="10" inputmode="numeric"') + inp('f-floor', 'الدور (0 = أرضي)', f.floor, 'min="0" inputmode="numeric"');
    more = sel('f-finish', 'مستوى التشطيب', idx(E.FINISH.slice(0, 3)), f.finish) + inp('f-age', 'عمر العقار (سنة)', f.age, 'min="0" inputmode="numeric"') + chk('f-front', 'واجهة على شارع رئيسي', f.front);
    now = [E.FINISH[+f.finish || 0], 'عمر ' + (f.age || 0) + ' سنة', +f.front ? 'واجهة رئيسية' : 'شارع جانبي'];
  } else if (t === 'industrial') {
    spec = sel('f-usage', 'نوع النشاط', idx(E.USAGE[t]), f.usage) + inp('f-units', 'مساحة الأرض (م²)', F.units, 'min="200" inputmode="numeric"') + inp('f-built', 'مساحة المباني (م²)', f.built, 'min="0" inputmode="numeric"');
    more = inp('f-age', 'عمر المباني (سنة)', f.age, 'min="0" inputmode="numeric"') + chk('f-power', 'قدرة كهربائية صناعية', f.power); now = ['عمر ' + (f.age || 0) + ' سنة', +f.power ? 'قدرة صناعية' : 'بلا قدرة صناعية'];
  } else if (t === 'hotel') {
    spec = sel('f-usage', 'التصنيف الفندقي', idx(E.USAGE[t]), f.usage) + inp('f-units', 'عدد الغرف', F.units, 'min="10" inputmode="numeric"');
    more = inp('f-age', 'عمر المنشأة (سنة)', f.age, 'min="0" inputmode="numeric"') + chk('f-nile', 'إطلالة نيلية', f.nile) + inp('f-adr', 'متوسط سعر الغرفة/ليلة', f.adr, 'min="0" placeholder="من العقارات المشابهة"') + inp('f-occ', 'نسبة الإشغال %', f.occ, 'min="5" max="100" placeholder="من العقارات المشابهة"'); now = ['عمر ' + (f.age || 0) + ' سنة', +f.nile ? 'إطلالة نيلية' : 'بلا إطلالة نيلية', f.adr ? 'سعر الغرفة ' + n0(f.adr) : 'سعر الغرفة والإشغال من العقارات المشابهة'];
  } else {
    spec = sel('f-usage', 'استخدام الأرض', [0, 6, 1, 3, 2, 4, 5].map(i => [i, E.USAGE[t][i]]), f.usage) + inp('f-units', 'المساحة (م²)', F.units, 'min="50" inputmode="numeric"');
  }
  const photo = AI.images && (t === 'residential' || t === 'commercial') ? `<div class="field wide"><span class="flabel">صورة من الداخل لاقتراح مستوى التشطيب</span><div class="actions"><input id="f-photo" type="file" accept="image/*" class="vh"><label for="f-photo" class="btn sm">اختر صورة</label><button type="button" class="btn sm" id="photo-run">حلّل الصورة</button><span class="small muted" id="photo-name">لم تُختر صورة</span></div><span class="small muted" id="photo-status">الاقتراح يراجعه المعاين قبل الاعتماد.</span></div>` : '';
  // خصائص يطلبها ملف التقييم ولا تذكرها بيانات المصدر: تُسجَّل في التقرير ولا تغيّر الرقم
  const extra = (t === 'hotel' || land ? '' : sel('f-dview', 'الإطلالة', [['', 'غير محددة']].concat(VIEWS.map(x => [x, x])), doc.view || ''));
  const rentIn = t === 'residential' ? rentFields(F, doc) : '';
  // سنة البناء وحالته: تدخلان في القيمة المرجعية فقط، لأن الإعلانات لا تذكرهما
  const built = t !== 'residential' ? '' : +f.completion === 2 ? '<p class="note wide">العقار تحت الإنشاء، فلا يُخصم منه عمر.</p>' : inp('f-dyear', 'سنة البناء', doc.year, `min="1800" max="${new Date().getFullYear()}" inputmode="numeric" placeholder="مثال: 2006"`) + sel('f-dcond', 'حالة المبنى', [['', 'غير محددة']].concat(Object.keys(E.COND).map(k => [k, E.COND[k]])), doc.cond || '');
  const landIn = t === 'residential' ? E.refPlaces(F.districtId, true) : [], landSel = landIn.length ? sel('f-dland', 'مكان الأرض', [['', 'حسب الحي أو المدينة']].concat(landIn.map(x => [x, x])), doc.land || '') : '';
  const sec = (title, sub) => `<h3 class="fsec">${title}${sub ? ` <small>${sub}</small>` : ''}</h3>`;
  return `<form class="form f4c" id="vform" novalidate>
    <div class="field wide"><span class="flabel">نوع العقار</span>${seg('ftype', TYPE_OPTS, t).replace('class="seg"', 'class="seg types"')}<div class="evline">${evTag(real ? 'real' : 'sim')}<span>${land ? `${n0(E.stats.byType.land.sale)} سعرًا من طروحات وقرارات رسمية في ${E.landCities.length} مدينة` : real ? `${n0(RS.clean)} إعلان بيع في ${RS.cities} مدينة` : 'أرقام تعرض طريقة الحساب، وليست أسعار سوق'}</span></div></div>
    ${sec('الموقع')}${loc}
    ${sec('المواصفات الأساسية')}${spec}
    ${built ? sec(landSel ? 'عمر المبنى ومكان الأرض' : 'عمر المبنى وحالته', 'لحساب القيمة المرجعية') + built + landSel : ''}
    ${land ? '' : `<details class="more" id="f-more"${S.more ? ' open' : ''}><summary><b>مواصفات إضافية (اختيارية)</b><span class="now">${now.map(esc).join(' · ')}</span></summary><div class="form f4c">${sec('تحسّن دقة التقدير')}${more}${photo}${rentIn ? sec('تؤثر في القيمة الإيجارية', 'لا تغيّر سعر البيع، لأن إعلانات البيع لا تذكرها') + rentIn : ''}${extra ? sec('تُسجَّل في التقرير', t === 'residential' ? 'لا تغيّر القيمة السوقية، لأن إعلانات المصدر لا تذكرها' : 'لا تغيّر الرقم') + extra : ''}</div></details>`}
    ${S.formErrors ? `<div class="errors" role="alert">${S.formErrors.map(esc).join('<br>')}</div>` : ''}
    <div class="actions submit"><button class="btn primary" type="submit">احسب التقدير</button><button class="btn" type="button" id="f-reset">املأ بمثال جاهز</button></div>
  </form>`;
}
// صفات تذكرها إعلانات الإيجار ولها أثر مقاس. المكان يُسأل عنه فقط عندما لا يوجد للحي المختار إيجارات باسمه
const RENT_CHK = [['kit', 'مطبخ مجهّز بالأجهزة'], ['maid', 'غرفة خدمة'], ['garden', 'حديقة خاصة'], ['gym', 'جيم مشترك'], ['pool', 'حمام سباحة خاص'], ['first', 'أول سكن']];
function rentFields(F, doc) {
  const r = F.rent || {}, house = [2, 3].includes(+F.f.usage), M = E.RENTM[house ? 'house' : 'apt'].coef, z = F.pocketId && E.P[F.pocketId], PL = E.rentPlaces(F.districtId).filter(p => p[house ? 'house' : 'apt']), known = z && PL.some(p => [z.ar, z.name].includes(p.ar));
  return (PL.length && !known ? sel('f-rplace', 'أقرب مكان له إيجارات', [['', 'حسب الحي أعلاه']].concat(PL.map(p => [p.ar, p.ar])), r.place || '') : '') + sel('f-rfur', 'الفرش', [['', 'غير مفروشة']].concat(M.partly ? [['partly', 'نصف مفروشة']] : [], [['yes', 'مفروشة بالكامل']]), r.fur || '')
    + (house ? '' : sel('f-relev', 'الأسانسير', [['', 'غير محدد'], ['yes', 'يوجد'], ['no', 'لا يوجد']], r.elev || '')) + inp('f-dfloor', 'الدور (0 = أرضي)', doc.floor, 'min="0" max="80" inputmode="numeric"') + RENT_CHK.filter(x => M[x[0]]).map(x => chk('f-r' + x[0], x[1], r[x[0]])).join('');
}
const inputOf = F => ({ type: F.type, districtId: F.districtId, pocketId: F.pocketId, street: F.street, units: F.units, f: F.f, _xy: F._xy, _exclude: F._exclude, rent: Object.assign({}, F.rent, { floor: (F.doc || {}).floor }) });
function readForm() {
  const g = id => { const el = $('#' + id); return el ? (el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value) : undefined; };
  const F = S.form, prevD = F.districtId, f = { usage: +g('f-usage') || 0 };
  F.gov = g('f-gov') || F.gov; delete F._exclude; F.districtId = g('f-district'); F.pocketId = g('f-sector') || null; F.street = g('f-street') || ''; F.units = g('f-units');
  if (F.districtId !== prevD || F.pocketId) delete F._xy;
  const map = { bed: 'f-bed', bath: 'f-bath', completion: 'f-completion', comp: 'f-comp', floor: 'f-floor', finish: 'f-finish', view: 'f-view', age: 'f-age', elev: 'f-elev', front: 'f-front', built: 'f-built', power: 'f-power', nile: 'f-nile', adr: 'f-adr', occ: 'f-occ', corner: 'f-corner', street: 'f-mainst', util: 'f-util' };
  for (const k in map) { const v = g(map[k]); if (v !== undefined) f[k] = v; }
  F.f = f; const was = F.doc || {}, keep = (id, k) => { const x = g(id); return x === undefined ? (was[k] || '') : x; };
  F.doc = { view: g('f-dview') || '', floor: g('f-dfloor') || '', year: keep('f-dyear', 'year'), cond: keep('f-dcond', 'cond'), land: g('f-dland') || '' };
  if (F.type === 'residential') { F.rent = { place: g('f-rplace') || '', fur: g('f-rfur') || '', elev: g('f-relev') || '' }; RENT_CHK.forEach(x => { if (g('f-r' + x[0])) F.rent[x[0]] = 1; }); }
}
function compute(logIt) {
  const F = S.form, v = E.valuate(inputOf(F));
  S.formErrors = v.code === 'invalid' ? v.errors : null;
  if (F.type === 'residential' && +F.f.completion !== 2 && E.badYear((F.doc || {}).year)) { S.formErrors = (S.formErrors || []).concat(`سنة البناء يجب أن تكون بين 1800 و${new Date().getFullYear()}.`); return; }
  if (v.code !== 'invalid') { const o = F.doc || {}; S.result = v; S.decision = null; S.dirty = false; S.dmode = 'keep'; const res = F.type === 'residential', built = res && +F.f.completion !== 2; S.refSnap = null; S.resultDoc = { gov: (E.D[F.districtId] || {}).gov, view: o.view, floor: !res ? '' : o.floor === '0' ? 'أرضي' : o.floor, year: built ? o.year : '', cond: built ? o.cond : '', land: res ? o.land : '' }; S.input = JSON.parse(JSON.stringify(inputOf(F))); if (logIt && v.ok) E.log('تقدير جديد', v.summary + ` — ${money(v.market.value)} (موثوقية ${v.confidence.gradeAr}، ${v.evidence !== 'sim' ? 'بيانات فعلية' : 'بيانات تجريبية'})`, USER()); if (logIt && !v.ok) E.log('تعذّر إصدار تقدير', `${v.typeAr} — ${v.district}: بيانات غير كافية`, USER()); }
}
function rangeBar(low, val, high, ticks, caption) {
  const all = [low, high].concat(ticks), lo = Math.min.apply(null, all) * .97, hi = Math.max.apply(null, all) * 1.03, P = x => ((x - lo) / (hi - lo) * 100).toFixed(2);
  return `<div class="range" aria-hidden="true"><div class="track">${ticks.map(t => `<i class="tick" style="left:${P(t)}%"></i>`).join('')}<div class="band" style="left:${P(low)}%;width:${(P(high) - P(low)).toFixed(2)}%"></div><div class="mark" style="left:${P(val)}%"></div></div><div class="ends" style="padding-left:${P(low)}%;padding-right:${(100 - P(high)).toFixed(2)}%"><span>${short(low)}</span><span>${short(high)}</span></div><div class="cap">${caption}</div></div>`;
}
function compsTable(list, unit, rent) {
  return `<div class="scroll"><table class="tbl cards comps"><thead><tr><th>العقار</th><th class="n">${rent ? 'الإيجار المعلن/شهر' : 'السعر المعلن'}</th><th class="n">سعر الوحدة</th><th class="n">بعد تعديل الفروق</th><th class="n">التشابه</th></tr></thead><tbody>${list.map(c => `<tr><td data-l="العقار"><span>${compName(c, unit)}</span></td><td data-l="${rent ? 'الإيجار المعلن/شهر' : 'السعر المعلن'}" class="n"><span>${short(c.ask)}${c.pay ? `<br><span class="muted small">تقسيط ${c.pay.years} سنوات</span>` : ''}</span></td><td data-l="سعر الوحدة" class="n">${n0(c.ppu)}</td><td data-l="بعد تعديل الفروق" class="n"><b>${n0(c.adjPpu)}</b></td><td data-l="التشابه" class="n">${c.sim}%</td></tr>`).join('')}</tbody></table></div>`;
}
const IVS_URL = 'https://viewpoint.pwc.com/dt/gx/en/ivsc/international_valuat/assets/IVS-effective-31-Jan-2022.pdf';
const compName = (c, unit) => `${esc(c.desc)}، ${n0(c.units)} ${esc(unit)}<br><span class="muted small">${esc(c.district)}${c.sector ? `، <bdi>${esc(c.sector)}</bdi>` : ''}<br><bdi>${esc(c.source)}</bdi>${c.ref ? ` <bdi>#${esc(c.ref)}</bdi>` : ''}</span>`;
function compsTableReal(list) {
  return `<div class="scroll"><table class="tbl cards comps" id="comps"><thead><tr><th>العقار</th><th class="n">السعر المعلن</th><th class="n">سعر المتر كاش</th><th class="n">بعد تعديل الفروق</th><th class="n">التشابه</th></tr></thead><tbody>${list.map(c => `<tr><td data-l="العقار"><span>${compName(c, 'م²')}</span></td><td data-l="السعر المعلن" class="n"><span>${short(c.ask)}<br><span class="muted small">${c.pay ? `${payText(c.pay)}<br>يساوي كاش <span class="cash">${short(c.cash)}</span>` : 'كاش'}</span></span></td><td data-l="سعر المتر كاش" class="n">${n0(c.ppu)}</td><td data-l="بعد تعديل الفروق" class="n"><b>${n0(c.adjPpu)}</b></td><td data-l="التشابه" class="n">${c.sim}%</td></tr>`).join('')}</tbody></table></div>`;
}
const payText = p => `تقسيط ${trim(p.years)} سنوات، مقدم ${Math.round(p.down * 100)}%`;
const rateLine = v => { const n = v.comparables.filter(c => c.pay).length, r = v.cashRate; return n ? `${n === 1 ? 'منها إعلان واحد بالتقسيط، حُوِّل' : n === 2 ? 'منها إعلانان بالتقسيط، حُوِّلا' : `منها ${n} بالتقسيط، حُوِّلت`} إلى ما يساويه السعر كاش اليوم بمعدل ${trim(r.value)}% سنويًا (<a href="${esc(r.url || '#sources/refs')}"${r.url ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(r.name)}</a>).` : 'كلها معروضة كاش.'; };
const srcLink = x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(x.src)}</bdi></a>`;
function anchorsHTML(v) {
  const a = v.anchors; if (!a || !a.items.length) return '';
  return `<div class="panel"><div class="phead"><h2>مقارنة بمؤشرات منشورة</h2><span class="sub">أرقام نشرتها جهات أخرى، وتحققنا من وجودها في صفحات مصادرها يوم ${fdate(DS.anchorsVerified)}. تُعرض للمقارنة فقط ولا تدخل في الحساب. أغلبها يشمل أسعار التقسيط دون تحويل، لذلك تكون أعلى.</span></div><div class="scroll"><table class="tbl"><thead><tr><th>المؤشر</th><th>المصدر</th><th>التاريخ</th><th class="n">جنيه/م²</th><th>العينة والأساس</th></tr></thead><tbody>${a.ours.map(o => `<tr class="ours"><td>${esc(o.label)}</td><td>مُقيِّم</td><td>${fdate(v.asOf)}</td><td class="n"><b>${n0(o.value)}</b></td><td class="muted">—</td></tr>`).join('')}${a.items.map(x => `<tr><td>${esc(x.ar)}</td><td>${srcLink(x)}</td><td>${fdate(x.date)}</td><td class="n">${n0(x.value)}</td><td class="muted">${esc(x.n)} · ${esc(x.basis)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
/* كيف حُسب الرقم: خطوات قابلة للمراجعة باليد */
function stepsHTML(v) {
  const mk = v.market, m = mk.methods, u = esc(v.unit), li = (t, n, unit) => `<li><span>${t}</span><b>${n}${unit ? ` <small>${unit}</small>` : ''}</b></li>`, per = 'جنيه/' + u, real = v.evidence === 'real'; let L = '';
  if (real) L = li(`${m[0].ar} <small class="muted">(${m[0].note})</small>`, n0(m[0].ppu), per) + li(`وسيط ${v.comparables.length} إعلانات مشابهة بسعر الكاش بعد تعديل الفروق`, n0(m[1].ppu), per) + li('متوسط الرقمين', n0(mk.ppu), per);
  else L = m.map(x => li(`${esc(x.ar)} <small class="muted">(وزن ${Math.round(x.weight * 100)}%)</small>`, n0(x.ppu), per)).join('') + li('المتوسط الموزون للطرق', n0(mk.ppu), per);
  if (isLand(v)) L = m.map(x => li(`${esc(x.ar)} <small class="muted">(${esc(x.note)})</small>`, n0(x.ppu), per)).join('') + (m.length > 1 ? li('متوسط الرقمين', n0(mk.ppu), per) : '');
  return `<ol class="steps">${L}<li class="sum"><span>× ${n0(v.units)} ${u}</span><b>${money(mk.value)}</b></li></ol>`;
}
// القيمة من رقمين ظاهرين: توقّع النموذج والعقارات المشابهة
function mixHTML(v) {
  const [ai, cs] = v.market.methods, per = 'جنيه/' + esc(v.unit), box = (cls, t, n, s) => `<div class="${cls}"><span>${t}</span><b>${n0(sig3(n))} <small>${per}</small></b><small>${s}</small></div>`;
  return `<p>القيمة السوقية هي متوسط رقمين: رقم يتوقعه نموذج الذكاء الاصطناعي، ورقم من عقارات مشابهة معروضة للبيع.</p>
    <div class="mix" id="mix">${box('ai', ai.ar, ai.ppu, `تعلّم من ${n0(ai.trained)} إعلان كيف يتغير السعر مع المكان والمساحة والمواصفات`)}${box('', 'العقارات المشابهة', cs.ppu, `وسيط ${v.comparables.length} إعلانات بسعر الكاش، بعد تعديل فروقها عن عقارك`)}${box('sum', 'متوسط الرقمين', v.market.ppu, `× ${n0(v.units)} ${esc(v.unit)} = القيمة السوقية`)}</div>`;
}
// السعر المنشور لنفس المكان والنوع، للمقارنة
const ptSrc = p => `${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(p.src.includes('Kaggle') ? 'Kaggle' : p.src)}</bdi></a>` : `<bdi>${esc(p.src)}</bdi>`}، ${fmonth(p.month)}`;
function checkHTML(v) {
  const c = v.check; if (!c) return ''; const who = `${E.UNIT_CLS[c.cls][0]} ${esc(c.place || v.district.ar)}`;
  return `<p class="diff" id="check">${c.state === 'inside' ? ICON.ok : ICON.warn}<span><b>مقارنة بسعر منشور:</b> متر ${who} ${n0(c.med)} جنيه، والمعتاد من ${n0(c.lo)} إلى ${n0(c.hi)} (${ptSrc(c)}، ${n0(c.n)} إعلانًا). تقديرنا ${c.state === 'inside' ? 'داخل هذا النطاق' : c.state === 'above' ? 'أعلى منه، فراجع التشطيب والكمبوند وقارن الإعلانات' : 'أقل منه، فراجع بيانات العقار وقارن الإعلانات'}.</span></p>`;
}
// لا تقدير منا، لكن للمكان سعر منشور
const publishedBox = v => { const c = v.check; if (!c) return ''; return `<div class="pubbox" id="pub-box"><b>سعر منشور للاسترشاد، وليس تقديرًا منا</b><p>متر ${E.UNIT_CLS[c.cls][0]} ${esc(c.place)}: <b>${n0(c.med)}</b> جنيه، والمعتاد من ${n0(c.lo)} إلى ${n0(c.hi)}.${v.units ? ` لمساحة ${n0(v.units)} م²: نحو <b>${money(c.med * v.units)}</b>، والمعتاد من ${short(c.lo * v.units)} إلى ${short(c.hi * v.units)}.` : ''}</p><small class="muted">المصدر: ${ptSrc(c)}، من ${n0(c.n)} إعلانًا. أسعار عرض.</small>${rentAvgLine(c)}</div>`; };
const rentAvgLine = c => { const a = c.cls === 'apt' && E.avgRentOf(c.cityId, c.place); return a ? `<p>متوسط إيجار شقة في ${esc(a.place)}: <b>${n0(a.monthly)}</b> جنيه في الشهر.</p><small class="muted">المصدر: <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.src)}</a>، ${fdate(a.date)}. لا يذكر المساحة.</small>` : ''; };
// ما يمكن للمقيّم فعله لرفع الموثوقية
function tipsHTML(v) {
  if (v.evidence !== 'real') return ''; const f = v.subject.f, T = [];
  if (!v.subject.pocketId) T.push(['f-sector', 'حدّد المجمّع أو الحي']);
  if (f.bed == null) T.push(['f-bed', 'أدخل عدد الغرف']);
  if (f.finish < 0) T.push(['f-finish', 'حدّد مستوى التشطيب']);
  if (!f.completion) T.push(['f-completion', 'حدّد حالة التسليم']);
  return T.length ? `<p class="small" style="margin-top:12px"><b>لتقدير أدق:</b></p><div class="tips">${T.map(x => `<button type="button" class="btn sm" data-focus="${x[0]}">${x[1]}</button>`).join('')}</div>` : '';
}
/* ---------- فلو التقييم: خمس خطوات بترتيب عمل المقيّم واللجنة ---------- */
const STEPS = [['بيانات العقار', 'أدخل موقع العقار ومواصفاته'], ['التقدير', 'راجع القيمة وأسبابها'], ['المقارنة', 'قارن بعقارات مشابهة'], ['المستندات والإرسال', 'أكمل المستندات وأرسل إلى اللجنة']];
const reach = () => (!S.result || S.dirty) ? 1 : !S.result.ok ? 2 : S.review ? 3 : 4;   // آخر خطوة متاحة الآن
const reset = () => { S.form = FORM0(); S.review = null; S.req = { id: null, docs: {}, inspect: null }; S.result = S.decision = S.refSnap = S.formErrors = null; S.dirty = false; S.dmode = 'keep'; S.pm = S.note = ''; S.dsure = null; S.calc = { open: false, sub: '' }; };
/* مكانان منفصلان: عقار يعمل عليه المقيّم (val)، وطلب مفتوح للقرار أو التقرير (case). فتح أحدهما لا يمسح الآخر */
const SLOT = ['form', 'review', 'req', 'result', 'decision', 'refSnap', 'formErrors', 'dirty', 'dmode', 'pm', 'note', 'dsure', 'calc', 'resultDoc', 'input']; let slot = 'val'; const slots = {};
const useSlot = n => { if (n === slot) return; slots[slot] = {}; SLOT.forEach(k => { slots[slot][k] = S[k]; }); slot = n; if (slots[n]) Object.assign(S, slots[n]); else reset(); };
const newValuation = () => { useSlot('val'); reset(); };
const loadCase = (q, d) => { useSlot('case'); reset(); const form = d && d.form || q && q.form; if (!form) return; S.form = JSON.parse(JSON.stringify(form)); S.req = { id: q ? q.id : null, docs: Object.assign({}, q && q.docs), inspect: q && q.inspect || null }; S.pm = q && q.pm || ''; compute(false); if (d) { S.decision = d; S.refSnap = d.refSnap || (S.result && refOf(S.result)); } };
const go = n => { const h = '#valuation' + (n > 1 ? '/' + n : ''); if (location.hash === h) render(); else location.hash = h; };
/* تصحيح بيانات قرار عليه اعتراض: شريط ثابت فوق الخطوات يرجع بالتقدير الجديد إلى ملف الاعتراض */
const F_AR = { bed: 'عدد الغرف', bath: 'عدد الحمّامات', completion: 'حالة التسليم', comp: 'داخل كمبوند', floor: 'الدور', finish: 'التشطيب', usage: 'نوع الوحدة', age: 'العمر', front: 'الواجهة', built: 'مساحة المباني', power: 'الكهرباء', nile: 'إطلالة نيلية', adr: 'سعر الليلة', occ: 'الإشغال', corner: 'ناصية', street: 'شارع رئيسي', util: 'المرافق' };
function formChanges(a, b) {
  const s = x => x == null || x === -1 || x === '-1' ? '' : String(x), L = [];
  for (const [k, ar] of [['type', 'نوع العقار'], ['districtId', 'المدينة'], ['pocketId', 'الحي'], ['street', 'الشارع'], ['units', 'المساحة']]) if (s(a[k]) !== s(b[k])) L.push(ar);
  for (const k in F_AR) if (s((a.f || {})[k]) !== s((b.f || {})[k])) L.push(F_AR[k]);
  for (const [k, ar] of [['view', 'الإطلالة'], ['floor', 'الدور'], ['year', 'سنة البناء'], ['cond', 'حالة المبنى']]) if (s((a.doc || {})[k]) !== s((b.doc || {})[k]) && !L.includes(ar)) L.push(ar);
  if (['place', 'fur', 'elev'].concat(RENT_CHK.map(x => x[0])).some(k => s((a.rent || {})[k]) !== s((b.rent || {})[k]))) L.push('مواصفات الإيجار');
  return L;
}
const reviewBar = () => !S.review ? '' : `<div class="rbar" id="review-bar"><span><b>تصحيح بيانات ${E.reqName(S.review)} بعد اعتراض.</b> ${S.result && S.result.ok && !S.dirty ? `التقدير بهذه البيانات ${money(S.result.market.value)}.` : 'عدّل ما تغيّر في البيانات، ثم احسب.'}</span><span class="actions">${S.result && S.result.ok && !S.dirty ? '<button type="button" class="btn sm primary" id="rv-save">استخدم هذا التقدير في الاعتراض</button>' : ''}<button type="button" class="btn sm" id="rv-cancel">إلغاء والرجوع للاعتراض</button></span></div>`;
function stepperHTML(cur) {
  const r = reach();
  return `<nav aria-label="خطوات التقييم"><ol class="stepper">${STEPS.map((s, i) => { const n = i + 1, done = n < cur && n <= r; return `<li class="${n === cur ? 'on' : done ? 'done' : ''}"><button type="button" data-step="${n}"${n === cur ? ' aria-current="step"' : ''}${n > r ? ' disabled' : ''}><span class="num">${done ? '✓' : n}</span><span class="t"><b>${s[0]}</b><small>${s[1]}</small></span></button></li>`; }).join('')}</ol></nav>`;
}
const openReqOf = () => S.req.id && E.state.requests.find(x => x.id === S.req.id) || null;
const backBar = () => { const q = openReqOf(); return !q || !q.back ? '' : `<div class="rbar" id="back-bar"><span><b>أعادت اللجنة ${E.reqName(q.id)}.</b> المطلوب: ${esc(q.back.why)} <span class="muted">(${esc(q.back.by)}، ${fdate(q.back.at)})</span></span></div>`; };
const stepNav = (prev, next) => `<div class="stepnav">${next ? `<button type="button" class="btn primary" data-step="${next[0]}">${next[1]}</button>` : ''}${prev ? `<button type="button" class="btn" data-step="${prev[0]}">${prev[1]}</button>` : ''}</div>`;
const confPill = v => pill(v.evidence === 'sim' && v.confidence.grade === 'high' ? 'medium' : v.confidence.grade, 'الموثوقية: ' + v.confidence.gradeAr);
const subjectLine = v => `${esc(v.summary)}${v.sector ? ' · <bdi>' + esc(v.sector) + '</bdi>' : ''}${v.street ? ' · ' + esc(v.street) : ''}`;
const stripHTML = v => `<div class="strip"><span class="what">${subjectLine(v)}</span><span><span class="muted">التقدير</span> <b>${money(v.market.value)}</b>${v.market.fixed ? '' : ` <span class="muted">(من ${short(v.market.low)} إلى ${short(v.market.high)})</span>`}</span>${v.evidence === 'sim' ? evTag('sim', evNote(v)) : confPill(v)}</div>`;
const evNote = v => isLand(v) ? 'أسعار طرح رسمية' : v.evidence === 'real' ? 'أسعار عرض' : 'ليست أسعار سوق';

/* ---- القيمة المرجعية: من التكلفة والأرقام المعتمدة، لا من الإعلانات */
const refOf = v => v.ok && v.evidence === 'real' ? E.reference(v, S.resultDoc) : null;
const refFrozen = v => S.decision ? S.refSnap : refOf(v);   // بعد القرار يثبت التقرير على أرقام وقت صدوره
const gapText = r => Math.abs(r.gap) < .005 ? 'تساوي القيمة السوقية تقريبًا' : `${r.gap > 0 ? 'أعلى' : 'أقل'} من السوقية بنسبة <span class="ltr">${Math.round(Math.abs(r.gap) * 100)}%</span>`;
const ageText = d => d.off ? 'لا خصم عمر: العقار تحت الإنشاء' : d.age < 1 ? 'لا خصم عمر: مبنى جديد' : `خصم العمر <span class="ltr">${Math.round(d.pct * 100)}%</span> من قيمة المبنى (${d.age} سنة)`;
function needText(r) { const L = r.ask.map(a => a.text).concat(r.need.map(x => x.need)), m = L.length - 3; return L.slice(0, 3).map(esc).join('، ') + (m > 0 ? `، و${m === 1 ? 'بند آخر' : m === 2 ? 'بندان آخران' : m + ' بنود أخرى'}` : ''); }
function refBox(r) {
  const top = `<div class="lbl">القيمة المرجعية (من التكلفة)</div>`, age = r.dep ? `<div class="per">${ageText(r.dep)}</div>` : '';
  if (r.ok) return `<div class="vbox ref">${top}<div class="big">${short(r.value)} <small>جنيه</small></div>${age}<div class="per">${r.status === 'approved' ? pill('ok', 'كل أرقامها معتمدة') : pill('warning', 'أولية: أرقام تحتاج مراجعة')}</div><div class="per"><a href="#sources">أرقامها من «إدخال الأرقام واعتمادها»</a></div></div>`;
  return `<div class="vbox ref na">${top}<div class="big">غير متاحة</div><div class="per">ناقص: ${needText(r)}.</div>${age}<div class="tips">${r.ask.map(a => `<button type="button" class="btn sm" data-focus="${a.focus}">${a.text}</button>`).join('')}${r.need.length ? `<button type="button" class="btn sm" data-need="${esc(r.need[0].key)}">أكمل الأرقام الناقصة</button>` : ''}</div></div>`;
}
const usedTable = r => `<div class="scroll"><table class="tbl cards"><thead><tr><th>البند</th><th class="n">القيمة</th><th>المصدر</th><th>التاريخ</th><th>الحالة</th></tr></thead><tbody>${r.used.map(x => `<tr><td data-l="البند">${esc(x.need)}</td><td data-l="القيمة" class="n">${refVal(x)}${x.kind === 'num' ? ` <span class="muted small">${esc(x.unit)}</span>` : ''}</td><td data-l="المصدر"><span>${refSrc(x)}</span></td><td data-l="التاريخ" class="nb">${refDate(x)}</td><td data-l="الحالة">${refPill(x.status)}</td></tr>`).join('')}${r.need.map(x => `<tr><td data-l="البند">${esc(x.need)}</td><td data-l="القيمة" class="n">—</td><td data-l="المصدر" class="muted">لا يوجد مصدر بعد</td><td data-l="التاريخ">—</td><td data-l="الحالة">${refPill('missing')}</td></tr>`).join('')}</tbody></table></div>`;
function refSteps(r, v) {
  const li = (t, n) => `<li><span>${t}</span><b>${n}</b></li>`, per = x => `${n0(x)} <small>جنيه/م²</small>`, d = r.dep;
  const age = d && !d.off && d.age >= 1 ? `<p class="small muted">خصم العمر: ${d.age} ÷ ${n0s(d.life)} سنة = ${Math.round(d.base * 100)}%${Math.abs(d.condRatio - 1) < 1e-9 ? '، والحالة عادية فلا تعديل' : `، ثم × ${trim(d.condRatio)} لأن الحالة ${esc(d.cond)} = ${Math.round(d.pct * 100)}%`}.</p>` : '';
  if (!r.ok) return `<p class="small">غير متاحة حتى تكتمل البنود الناقصة.</p>${age}`;
  return `<ol class="steps">${li(`نصيب المتر من الأرض (${n0(r.land)} ÷ ${n0s(r.far)})`, per(r.landShare))}${li('تكلفة بناء المتر اليوم', per(r.build))}${li(`المبنى بعد خصم العمر (${Math.round(d.pct * 100)}%)`, per(r.buildNet))}${li(`الأرض والمبنى + تكاليف غير مباشرة ${trim(r.fees)}% + ربح مطور ${trim(r.profit)}%`, per((r.landShare + r.buildNet) * (1 + r.fees / 100) * (1 + r.profit / 100)))}${r.view == null ? '' : li('تعديل الإطلالة', pct(r.view / 100))}<li class="sum"><span>× ${n0(v.units)} م²</span><b>${money(r.value)}</b></li></ol>${age}`;
}

/* ---- خطوة 2: التقدير */
const rentRange = r => r.low == null ? '' : `${short(r.low / 12)} – ${short(r.high / 12)}`;
const rentSrc = r => (r.sources || []).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.name)}</a> (${fdate(x.date)})`).join('، ');
const rentLine = r => r.model ? `${esc(r.baseLabel)}${r.steps.length ? '، ثم ' + r.steps.map(x => esc(x.label)).join('، ') : ''}` : r.contracts ? `من ${n0(r.contracts)} عقد إيجار مسجّل` : r.published ? `وسيط ${r.n} ${r.n > 10 ? 'إيجارًا معروضًا' : 'إيجارات معروضة'}: ${esc(r.group)}` : r.avgOnly ? `متوسط شقة في ${esc(r.where)}، دون مراعاة المساحة` : '';
/* الإيجار دائمًا للعقار المكتوب في النموذج وحده، فنسمّيه بنوعه وحجمه بدل كلمة «الوحدة» */
const RENT_THING = {
  residential: ['هذه الشقة', 'هذا الدوبلكس أو البنتهاوس', 'هذا التاون أو التوين هاوس', 'هذه الفيلا', 'هذا الشاليه'],
  commercial: ['هذا المحل', 'هذا المكتب', 'هذا المقر الإداري'], industrial: ['المصنع بأرضه ومبانيه', 'المخزن بأرضه ومبانيه']
};
const rentThing = v => v.type === 'hotel' ? 'الفندق كله' : v.type === 'land' ? 'قطعة الأرض' : v.type === 'residential' && v.subject.f.usage === 0 && v.subject.f.bed === 0 ? 'هذا الاستوديو' : RENT_THING[v.type][v.subject.f.usage] || 'هذا العقار';
const rentSize = v => v.type === 'hotel' ? `${n0(v.units)} ${v.units % 100 >= 3 && v.units % 100 <= 10 ? 'غرف' : 'غرفة'}` : `${v.type === 'industrial' ? 'الأرض ' : ''}${n0(v.units)} م²`;
const rentName = v => `إيجار ${rentThing(v)}${v.rent.avgOnly ? '' : ` (${rentSize(v)})`}`;   // متوسط المكان لا يعرف المساحة، فلا نكتبها بجانبه
const inBuilding = v => ['residential', 'commercial'].includes(v.type) && v.subject.f.usage < 2;   // جزء من عمارة غالبًا: هنا يحدث اللبس
// إيجار المتر أو الغرفة بأقل كسور تجعل ضربه في الحجم يعطي الرقم المعروض نفسه
const rentPer = v => { const r = v.rent; let x = 0; for (let d = 0; d < 4; d++) { x = +r.ppuMonthly.toFixed(d); if (sig3(x * v.units) === sig3(r.monthly)) break; } return x.toLocaleString('en-US'); };
function rentMath(v) {
  const r = v.rent, h = v.type === 'hotel', plot = v.type === 'industrial';
  return `<ol class="steps narrow" id="rent-calc"><li><span>${h ? 'إيجار الغرفة الواحدة في الشهر' : plot ? 'إيجار متر الأرض بما عليه من مبانٍ في الشهر' : 'إيجار المتر الواحد في الشهر'}${r.ppuYear ? ` <small class="muted">(${n0(r.ppuYear)} في السنة ÷ 12)</small>` : ''}</span><b>${rentPer(v)} <small>جنيه</small></b></li><li><span>${h ? 'عدد الغرف' : plot ? 'مساحة الأرض' : 'المساحة'}</span><b>× ${h ? rentSize(v) : n0(v.units) + ' م²'}</b></li><li class="sum"><span>إيجار ${rentThing(v)} في الشهر <small class="muted">(مقرّب)</small></span><b>${short(r.monthly)} <small>جنيه</small></b></li></ol>`;
}
// من أين جاء إيجار المتر أو الغرفة، بكلام بسيط ومن قيم النتيجة نفسها
function rentWhy(v) {
  const r = v.rent, rule = k => ((v.assumptions || []).find(a => a.label.includes(k)) || {}).value;
  if (r.contracts) return `${esc(r.method.split(': ')[0])}. الوسيط هو الرقم الذي في المنتصف.`;
  if (r.published && r.group) return `إيجار المتر هو الرقم الذي في المنتصف بين ${n0(r.n)} وحدة غير مفروشة معروضة للإيجار (${esc(r.group)}) في ${esc(r.where)}.`;
  if (v.evidence !== 'sim') return esc(r.method);
  if (v.type === 'hotel') { const m = v.market.methods.find(x => x.key === 'income'), [inc, from] = m ? m.note.split(' (') : [], share = rule('نسبة الإيجار من إيرادات الغرف'); return inc && share ? `إيجار الغرفة تقريبًا: ${esc(inc)} × 365 ليلة × ${esc(share)} ÷ 12 شهرًا. نسبة ${esc(share)} هي نصيب الإيجار من دخل الغرف، وهي افتراض.${from ? ' سعر الليلة والإشغال من فنادق مشابهة.' : ''}` : esc(r.method); }
  const n = (/\((\d+)\)/.exec(r.method) || [])[1], cut = rule('خصم التفاوض على الإيجار');
  return `إيجار ${v.type === 'industrial' ? 'متر الأرض' : 'المتر'} هو متوسط رقمين: إيجار ${n ? n0(+n) + ' ' : ''}عقارات مشابهة بعد تعديل الفروق، وتوقّع النظام من كل الإيجارات المسجّلة عنده.${cut ? ` ثم نخصم ${esc(cut)} للتفاوض.` : ''}`;
}
function rentCalc(v) {
  const r = v.rent;
  if (!r.ok) return `<section id="calc-rent"><h3 class="h3">القيمة الإيجارية</h3><p class="small">${esc(r.reason)}</p></section>`;
  return `<section id="calc-rent"><h3 class="h3">${rentName(v)} في الشهر</h3>${inBuilding(v) || v.evidence === 'sim' ? `<p class="small">${inBuilding(v) ? 'ليس إيجار العمارة. ' : ''}${v.evidence !== 'sim' ? '' : '<b>أرقام تجريبية</b> لشرح طريقة الحساب، وليست إيجارات من السوق.'}</p>` : ''}
    ${r.model ? `<ol class="steps" id="rent-calc"><li><span>${esc(r.baseLabel)} <small class="muted">(من ${n0(r.n)} إعلان)</small></span><b>${n0(sig3(r.base))}</b></li>${r.steps.map(x => `<li><span>${esc(x.label)} <small class="muted">(من ${n0(x.n)} إعلان)</small></span><b>${pct(x.pct)}</b></li>`).join('')}<li class="sum"><span>إيجار ${rentThing(v)} في الشهر</span><b>${n0(sig3(r.monthly))} <small>جنيه</small></b></li></ol>${r.notes.length ? `<ul class="rnotes">${r.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="small muted">جُرّب على ${n0(r.test.n)} إعلان إيجار لم يرها: نصفها فرقه أقل من ${Math.round(r.test.med * 100)}%. عمر المبنى لا يدخل هنا، لأن إعلانات الإيجار لا تذكره. <a href="#price-map" data-rentmap>ما الذي يغيّر الإيجار؟</a></p>` : ''}
    ${r.model ? '' : `${r.ppuMonthly ? rentMath(v) : ''}<p class="small">${rentWhy(v)}</p>${r.note ? `<p class="small">${esc(r.note)}</p>` : ''}`}
    ${(r.examples || []).length ? `<div class="scroll"><table class="tbl cards" id="rent-ex"><thead><tr><th>أقرب الوحدات مساحةً</th><th class="n">المساحة</th><th class="n">الإيجار في الشهر</th></tr></thead><tbody>${r.examples.map(x => `<tr><td data-l="الوحدة"><span><bdi>${esc(x.place)}</bdi>، ${esc(E.D[x.cityId].ar)}</span></td><td data-l="المساحة" class="n">${n0(x.units)} م²</td><td data-l="الإيجار في الشهر" class="n"><b>${n0(x.monthly)}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
    <p class="small muted">${rentRange(r) ? `النطاق المتوقع: من ${rentRange(r).replace(' – ', ' إلى ')} جنيه في الشهر. ` : ''}${rentSrc(r) ? 'المصدر: ' + rentSrc(r) + '. ' : ''}${r.published ? 'إيجارات معروضة وليست عقودًا موقّعة.' : ''}</p></section>`;
}
const subFold = (id, t, hint, body) => `<details class="dsec" id="${id}" name="calc-sub"${S.calc.sub === id ? ' open' : ''}><summary><b>${t}</b><small>${hint}</small></summary><div class="dsec-in">${body}</div></details>`;
function calcHTML(v, ref) {
  const real = v.evidence === 'real', mk = v.market, ticks = v.comparables.map(c => c.adjPpu * v.units), maxF = Math.max.apply(null, v.factors.map(f => Math.abs(f.pct))) || 1;
  return `<details class="panel fold" id="calc"${S.calc.open ? ' open' : ''}><summary><h2>راجع الحساب بالتفصيل</h2></summary><div class="subs">
    ${subFold('sub-market', 'القيمة السوقية', 'من أين جاء الرقم', `${isLand(v) ? `<p>${v.mode === 'decree' ? 'السعر محدد بقرار مجلس الوزراء، فلا يوجد تقدير هنا: سعر المتر × المساحة.' : v.mode === 'published' ? 'السعر المنشور رسميًا للمدينة × المساحة، بلا أي تعديل.' : 'القيمة متوسط رقمين: رقم يتوقعه نموذج الذكاء الاصطناعي، ورقم من قطع مشابهة في الطرح الرسمي.'}</p>` : real ? mixHTML(v) : `<p>القيمة محسوبة من ${v.comparables.length} سجلات تجريبية مشابهة، بعد تعديل الفروق.</p>`}${stepsHTML(v)}${mk.fixed ? '' : rangeBar(mk.low, mk.value, mk.high, ticks, v.mode === 'published' ? 'أقل وأعلى سعر منشور للمدينة.' : 'النطاق المرجّح (80%). الشرطات الصغيرة: العقارات المشابهة.')}${checkHTML(v)}`)}
    ${subFold('sub-rent', 'القيمة الإيجارية', v.rent.ok ? `كيف حُسب إيجار ${rentThing(v)} في الشهر` : 'غير متاحة، وهنا السبب', rentCalc(v))}
    ${ref ? subFold('calc-ref', 'القيمة المرجعية (من التكلفة)', ref.ok ? 'الأرض والبناء بعد خصم العمر' : 'غير متاحة، وهنا الأرقام الناقصة', `${refBox(ref)}${refSteps(ref, v)}${usedTable(ref)}${ref.viewSkipped ? '<p class="small muted">الإطلالة لم تغيّر القيمة، لأن نسبتها بلا مصدر.</p>' : ''}`) : ''}
    ${subFold('sub-why', 'العوامل والموثوقية', 'كل ما أثّر في الرقم', `<div class="grid2 even"><section><h3 class="h3">الموثوقية ${v.confidence.gradeAr} (${v.confidence.score} من 100)</h3><ul class="reasons">${v.confidence.reasons.map(x => `<li class="${x.ok ? '' : 'no'}">${esc(x.text)}</li>`).join('')}</ul></section>
      <section${v.factors.length ? '' : ' hidden'}><h3 class="h3">كل العوامل المؤثرة <small class="muted">${isLand(v) ? 'مقارنةً بمتوسط القطع المعلنة' : `مقارنةً بالعقار المعتاد في ${esc(v.district.ar)}`}</small></h3><div class="fbars">${v.factors.map(f => { const w = Math.max(2, Math.abs(f.pct) / maxF * 50).toFixed(1); return `<div class="fbar ${f.pct < 0 ? 'neg' : ''}"><span>${esc(f.label)}</span><span class="trk"><i style="width:${w}%"></i></span><span class="v">${pct(f.pct)}</span></div>`; }).join('')}</div></section></div>`)}
    ${real ? subFold('sub-old', 'السعر القديم والحديث', 'قيمة العقار نفسه بأسعار شهر سابق', oldNewHTML(v)) : ''}
    ${subFold('sub-src', 'المصادر وقواعد الحساب', 'من أين البيانات ومتى تحدّثت', `<div class="grid2 even">
      <section><h3 class="h3">مصادر البيانات وتاريخ تحديثها</h3><p class="small muted">${isLand(v) ? 'أسعار معلنة من هيئة المجتمعات العمرانية ومجلس الوزراء، نقلًا عن الصحف المذكورة.' : real ? `مجموعة البيانات <bdi>${esc(DS.dataset)}</bdi> على ${esc(DS.host)} · رخصة ${esc(DS.license)} · فترة الرصد ${fdate(RS.dateMin)} – ${fdate(RS.dateMax)}` : 'سجلات تجريبية · تاريخ اللقطة: ' + fdate(v.asOf)}</p>
        <table class="tbl"><thead><tr><th>${isLand(v) ? 'الإعلان' : real ? 'المنصة' : 'المصدر (تجريبي)'}</th><th class="n">حالات مستخدمة</th><th>${isLand(v) ? 'تاريخ النشر' : real ? 'أحدث رصد' : 'أحدث إعلان'}</th></tr></thead><tbody>${v.sources.map(s => `<tr><td>${s.url ? landSrc(s) : `<bdi>${esc(s.name)}</bdi>`}</td><td class="n">${s.count}</td><td>${fdate(s.latest)}</td></tr>`).join('')}</tbody></table></section>
      <section><h3 class="h3">قواعد الحساب</h3><dl class="kv">${v.assumptions.map(a => `<dt>${esc(a.label)}</dt><dd>${esc(a.value)}</dd>`).join('')}</dl></section>
    </div>${anchorsHTML(v).replace('class="panel"', 'class="plain"')}`)}</div></details>`;
}
document.addEventListener('toggle', e => { const d = e.target; if (!d.isConnected) return; if (d.id === 'calc') S.calc.open = d.open; else if (d.classList && d.classList.contains("dsec")) { if (d.open) S.calc.sub = d.id; else if (S.calc.sub === d.id) S.calc.sub = ''; } }, true);
/* أهم ثلاثة عوامل بكلام قصير. أثر المدينة وأثر الحي يُضربان في أثر واحد للموقع */
function topFactors(v) {
  const isLoc = f => /مقارنةً بمتوسط|خارج المناطق الفرعية|موقع العقار داخل/.test(f.label), loc = v.factors.filter(isLoc), L = v.factors.filter(f => !isLoc(f));
  if (loc.length) L.push({ label: 'الموقع: ' + (v.sector ? v.sector + '، ' : '') + v.district.ar, pct: loc.reduce((a, f) => a * (1 + f.pct), 1) - 1 });
  return L.filter(f => Math.abs(f.pct) >= .005).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, 3);
}
// جملة واحدة للموثوقية: الخروج عن السعر المعتاد أولًا لأنه يحتاج مراجعة
function whyTrust(v) {
  const c = v.check, bad = v.confidence.reasons.filter(x => !x.ok), who = c && `${E.UNIT_CLS[c.cls][0]} ${esc(c.place || v.district.ar)}`;
  if (c && c.state !== 'inside') return `سعر المتر ${c.state === 'above' ? 'أعلى' : 'أقل'} من المعتاد لـ${who}. ${c.state === 'above' ? 'راجع التشطيب والكمبوند.' : 'راجع بيانات العقار.'}`;
  const good = v.confidence.reasons.filter(x => x.ok), fine = v.confidence.grade === 'high';
  return esc(((fine ? good[0] : bad[0]) || v.confidence.reasons[0]).text);
}
const ymOf = d => String(d).slice(0, 7);
function oldAt(v, m) {
  const prev = PREV && m === ymOf(PREV.real.stats.dateMax) && S.input ? PREV.valuate(S.input) : null, mk = E.oldMarket(v).find(p => p.month === m);
  return { m, prev: prev && prev.ok ? prev : null, mk, ref: E.reference(v, Object.assign({}, S.resultDoc, { at: m })) };
}
const oldMonths = v => { const M = E.priceMonths(v, S.resultDoc), p = PREV && ymOf(PREV.real.stats.dateMax); return (p && p < ymOf(v.asOf) && !M.includes(p) ? M.concat(p) : M).sort().reverse(); };
function oldRows(v, o) {
  const now = refFrozen(v), mk = v.market, gone = t => `<span class="muted">${t}</span>`, ot = o.prev ? `<b>${money(o.prev.market.value)}</b><small>الحساب نفسه على إعلانات ${fmonth(o.m)}</small>` : o.mk ? `<b>${money(o.mk.value)}</b><small>${n0(o.mk.med)} للمتر × ${n0(v.units)}. متوسط منشور لـ${E.UNIT_CLS[o.mk.cls][0]} ${esc(o.mk.place || v.district.ar)} من ${n0(o.mk.n)} إعلان: ${ptSrc(o.mk)}</small>` : gone('لا يوجد سعر منشور لهذا الشهر');
  const rt = r => !r ? '—' : r.ok ? `<b>${money(r.value)}</b>` : gone('غير متاحة. ناقص: ' + needText(r)), part = k => { const a = (o.ref.used || []).find(x => x.key.startsWith(k) && x.old), b = now && now.used.find(x => x.key.startsWith(k)); return !a ? '' : `<tr><td data-l="القيمة">${k === 'land:' ? 'سعر متر الأرض' : 'تكلفة بناء المتر'}</td><td data-l="السعر الحديث">${b ? `<span><b>${refVal(b)}</b><small>${refSrc(b)}، ${fdate(b.date)}</small></span>` : '—'}</td><td data-l="السعر القديم"><span><b>${refVal(a)}</b><small>${refSrc(a)}، ${fdate(a.date)}</small></span></td></tr>`; };
  return `<tr><td data-l="القيمة"><b>السوقية</b></td><td data-l="السعر الحديث"><span><b>${money(mk.value)}</b><small>تقدير النظام من إعلانات ${fmonth(ymOf(v.asOf))}</small></span></td><td data-l="السعر القديم"><span>${ot}</span></td></tr>
    <tr><td data-l="القيمة"><b>المرجعية</b></td><td data-l="السعر الحديث"><span>${rt(now)}</span></td><td data-l="السعر القديم"><span>${rt(o.ref)}</span></td></tr>${part('land:')}${part('build:')}`;
}
const oldTable = (v, o) => `<table class="tbl cards ptab" id="old-table"><thead><tr><th scope="col">القيمة</th><th scope="col">السعر الحديث</th><th scope="col">السعر القديم: ${fmonth(o.m)}</th></tr></thead><tbody>${oldRows(v, o)}</tbody></table>`;
function oldNewHTML(v) {
  if (v.evidence !== 'real') return ''; const M = oldMonths(v), on = M.includes(S.pm) ? S.pm : (S.pm = ''), cls = E.clsOfUnit(v.subject.f), ser = E.priceSeries(v.district.id, cls).filter(x => x.change != null && (!x.place || x.place === v.sector)).sort((a, b) => !!b.place - !!a.place)[0];
  return `<div id="old-new"><div class="phead"><span class="sub">التقدير أعلاه بأحدث سعر دائمًا. اختر «السعر القديم» لترى قيمة العقار نفسه بأسعار شهر سابق.</span></div>
    <div class="mf-row">${seg('pmode', [['new', 'السعر الحديث'], ['old', 'السعر القديم']], on ? 'old' : 'new')}${on ? `<div class="field inl"><label for="pm-month">أسعار شهر</label><select id="pm-month">${M.map(m => `<option value="${m}"${m === on ? ' selected' : ''}>${fmonth(m)}</option>`).join('')}</select></div>` : ''}</div>
    ${!M.length ? '<p class="muted">لا يوجد سعر سابق محفوظ لهذا المكان. عند إدخال سعر جديد يُحفظ السابق بشهره تلقائيًا.</p>' : on ? oldTable(v, oldAt(v, on)) + '<p class="note">سعر الأرض والبناء هو آخر سعر معروف حتى هذا الشهر. لا نحسب نسبة زيادة بين العمودين عندما يختلف المصدر، لأن اختلاف الإعلانات أو القطع يظهر كأنه تغيّر في السعر. يظهر هذا الجدول في التقرير ما دام «السعر القديم» مختارًا.</p>' : `<p class="small">أحدث سعر متاح: إعلانات البيع ${fdate(v.asOf)}. <a href="#sources" data-updates>مواعيد تحديث باقي الأسعار</a>.</p>`}
    ${ser ? `<p class="diff" id="same-src">${ICON.ok}<span><b>التغيّر في المصدر نفسه:</b> متر ${E.UNIT_CLS[cls][0]} ${esc(ser.place || v.district.ar)} من ${fmonth(ser.points[0].month)} إلى ${fmonth(ser.points[ser.points.length - 1].month)}: ${pct(ser.change)} (${esc(ser.src)}).</span></p>` : ''}</div>`;
}
function estimateHTML(v) {
  if (!v.ok) return `<div class="empty"><h2>لا يمكن إصدار تقدير موثوق لهذا العقار</h2><p>${pill('low', 'بيانات غير كافية')} &nbsp; ${esc(v.typeAr)} في ${esc(v.district)}</p><ul>${v.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>${publishedBox(v)}<p style="margin-top:12px"><b>ما يمكن فعله</b></p><ul>${v.suggestions.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>${stepNav([1, 'عدّل بيانات العقار'])}`;
  const real = v.evidence === 'real', mk = v.market, r = v.rent, ref = refOf(v), tips = tipsHTML(v);
  return `
  <div class="cert"><div class="cert-in">
    <div class="cert-top"><span class="what">${subjectLine(v)}</span><span class="cert-tags">${evTag(v.evidence, evNote(v))}${confPill(v)}</span></div>
    ${v.fieldVisit ? `<div class="callout">${ICON.warn}<div><b>يُوصى بمعاينة ميدانية قبل الاعتماد.</b> البيانات لا تكفي للاعتماد على الرقم وحده.</div></div>` : ''}
    <div class="values v2" id="vals">
      <div class="vbox"><div class="lbl">${isLand(v) && v.mode !== 'model' ? 'السعر الرسمي (بيع)' : 'القيمة السوقية (بيع)'}</div><div class="big">${short(mk.value)} <small>جنيه</small></div><div class="per">${mk.fixed ? `${n0(mk.ppu)} جنيه للمتر، ${v.mode === 'decree' ? 'سعر محدد بقرار رسمي' : 'سعر رسمي منشور'}` : `من ${short(mk.low)} إلى ${short(mk.high)}`}</div></div>
      <div class="vbox rent"><div class="lbl">القيمة الإيجارية: ${rentName(v)}</div>${r.ok ? `<div class="big">${short(r.monthly)} <small>جنيه في الشهر</small></div>${rentRange(r) ? `<div class="per">من ${rentRange(r).replace(' – ', ' إلى ')}</div>` : ''}` : `<p class="note">${esc(r.reason)}</p>`}</div>
    </div>
    ${ref && ref.ok ? `<p class="diff">${ref.outside ? ICON.warn : ICON.ok}<span>القيمة المرجعية (من التكلفة) <b>${money(ref.value)}</b>: ${gapText(ref)}، و${ref.outside ? 'خارج' : 'داخل'} نطاق السوق.</span></p>` : ''}
    <dl class="facts">
      <div><dt>ما أثّر في السعر</dt><dd>${v.factors.length ? '' : `<span>المدينة والاستخدام فقط: السعر واحد لكل قطع ${esc(v.district.ar)} في هذا الاستخدام.</span>`}<ul id="top-factors">${topFactors(v).map(f => `<li class="${f.pct < 0 ? 'down' : 'up'}"><b>${f.pct < 0 ? '↓ يخفض' : '↑ يرفع'}</b> ${esc(f.label)}</li>`).join('')}</ul></dd></div>
      <div><dt>لماذا الموثوقية ${v.confidence.gradeAr}؟</dt><dd id="why-trust">${whyTrust(v)}${tips}</dd></div>
      <div><dt>المصدر والتاريخ</dt><dd class="srcline">${isLand(v) ? `<span>البيع: ${v.sources.map(landSrc).join('، ')}، أحدث سعر ${fdate(v.asOf)}</span>${r.ok ? `<span>الإيجار: ${rentSrc(r)}</span>` : ''}` : real ? `<span>البيع: ${v.comparables.length} إعلانات من ${v.sources.map(s => `<bdi>${esc(s.name)}</bdi>`).join('، ')}، آخر تحديث ${fdate(v.asOf)}</span>${r.ok && rentSrc(r) ? `<span>الإيجار: ${rentSrc(r)}</span>` : ''}` : `<span>سجلات تجريبية · آخر تحديث للبيانات: ${fdate(v.asOf)}</span>`}</dd></div>
    </dl>
  ${real && S.resultDoc && (S.resultDoc.year || S.resultDoc.cond) ? '<p class="note" id="age-note">عمر المبنى وحالته لم يدخلا في القيمة السوقية، لأن إعلانات البيع لا تذكرهما. راجعهما في المعاينة.</p>' : ''}</div></div>
  ${calcHTML(v, ref)}
  ${stepNav([1, 'عدّل البيانات'], [3, 'التالي: قارن بعقارات مشابهة'])}`;
}

/* ---- خطوة 3: المقارنة */
const spread = L => { const a = L.map(c => c.adjPpu); return { n: a.length, avg: a.reduce((s, x) => s + x, 0) / a.length, min: Math.min.apply(null, a), max: Math.max.apply(null, a) }; };
function spreadTiles(L, v, mine, per) {
  const s = spread(L), t = (l, x, sub) => `<div class="tile"><div class="lbl">${l}</div><div class="val">${n0(sig3(x))}</div><div class="sub">${sub}</div></div>`;
  return `<div class="tiles t3 cmp">${t('متوسط العقارات المشابهة', s.avg, per)}<div class="tile"><div class="lbl">من أقل سعر إلى أعلى سعر</div><div class="val">${n0(sig3(s.min))} – ${n0(sig3(s.max))}</div><div class="sub">${per}</div></div>${t('تقدير عقارك', mine, `الفرق عن المتوسط ${pct(mine / s.avg - 1, 0)}`)}</div>`;
}
/* الأراضي: جدول القطع المعلنة، وأمثلة حق الانتفاع المنشورة */
const landSrc = s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a> (${esc(s.via)})`;
function landCompare(v) {
  const decree = v.mode === 'decree', mod = v.mode === 'model', t = decree ? 'سعر الأرض الصناعية في القرار نفسه' : mod ? 'قطع مشابهة في الطرح الرسمي' : `الأسعار الرسمية المنشورة في ${esc(v.district.ar)}`;
  const note = decree ? 'أسعار المدن الأخرى للمقارنة فقط، ولا تدخل في الحساب.' : mod ? (v.widened ? `لا توجد قطع من هذا الاستخدام في ${esc(v.district.ar)}، فهذه قطع من مدن أخرى بعد تعديل فرق المدينة.` : 'الأقرب في المساحة أولًا.') : '';
  return `<div class="panel"><div class="phead"><h2>${t}</h2>${evTag(v.evidence, evNote(v))}${note ? `<span class="sub">${note}</span>` : ''}</div>
    ${mod && v.comparables.length > 1 ? spreadTiles(v.comparables, v, v.market.ppu, 'جنيه لكل م²') : ''}
    <div class="scroll"><table class="tbl cards" id="comps"><thead><tr><th>القطعة</th><th>المدينة</th>${decree ? '' : '<th class="n">المساحة</th>'}<th class="n">سعر المتر المعلن</th>${mod ? '<th class="n">بعد تعديل الفروق</th>' : ''}<th>المصدر</th></tr></thead><tbody>${v.comparables.map(c => `<tr><td data-l="القطعة">${esc(c.desc)}</td><td data-l="المدينة">${esc(c.district)}</td>${decree ? '' : `<td data-l="المساحة" class="n">${c.units ? n0(c.units) + ' م²' : 'غير مذكورة'}</td>`}<td data-l="سعر المتر المعلن" class="n"><b>${n0(c.ppu)}</b></td>${mod ? `<td data-l="بعد تعديل الفروق" class="n">${n0(c.adjPpu)}</td>` : ''}<td data-l="المصدر"><span><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.source)}</a><br><span class="muted small">${fdate(c.date)}</span></span></td></tr>`).join('')}</tbody></table></div></div>
  ${!v.rent.ok && v.rent.published ? `<details class="panel fold" id="land-usu"><summary><h2>أمثلة منشورة لإيجار أراضي الدولة (حق الانتفاع)</h2></summary><p class="small">للاطلاع فقط. الفرق بينها كبير، فلا تكفي لحساب إيجار أرضك.</p><div class="scroll"><table class="tbl cards"><thead><tr><th>النشاط</th><th>المدينة</th><th class="n">المساحة</th><th class="n">إيجار المتر في الشهر</th><th>المصدر</th></tr></thead><tbody>${v.rent.published.map(u => `<tr><td data-l="النشاط">${esc(u.t)}</td><td data-l="المدينة">${esc(u.ar)}</td><td data-l="المساحة" class="n">${n0(u.units)} م²</td><td data-l="إيجار المتر في الشهر" class="n"><b>${(u.ppuYear / 12).toFixed(1)}</b> جنيه</td><td data-l="المصدر"><span><a href="${esc(u.src.url)}" target="_blank" rel="noopener noreferrer">${esc(u.src.via)}</a>، ${fdate(u.src.date)}</span></td></tr>`).join('')}</tbody></table></div></details>` : ''}`;
}
/* قرارات سابقة في المنطقة: للعلم، ولا تدخل في أي حساب */
const vsEst = (a, b) => Math.abs(a / b - 1) < 5e-4 ? 'مثل التقدير' : `${a > b ? 'أعلى' : 'أقل'} من التقدير بـ ${(Math.abs(a / b - 1) * 100).toFixed(1)}%`;
function pastHTML(v) {
  const L = E.pastDecisions(v.type, v.district.id, S.decision && S.decision.id).slice(0, 10); if (!L.length) return '';
  return `<details class="panel fold" id="past"><summary><h2>قرارات سابقة للجنة في ${esc(v.district.ar)} (${L.length})</h2></summary><p class="small muted" style="margin-bottom:10px">للعلم فقط، ولا تغيّر تقدير هذا العقار.</p><div class="scroll"><table class="tbl cards"><thead><tr><th>العقار</th><th class="n">تقدير النظام</th><th class="n">قيمة اللجنة</th><th>التاريخ</th></tr></thead><tbody>${L.map(d => `<tr><td data-l="العقار">${esc(d.summary)}</td><td data-l="تقدير النظام" class="n">${short(d.estimate)}</td><td data-l="قيمة اللجنة" class="n"><span><b>${short(d.approved)}</b><br><span class="muted small">${vsEst(d.approved, d.estimate)}</span></span></td><td data-l="التاريخ">${fdate(d.at)}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function compareHTML(v) {
  const real = v.evidence === 'real', u = esc(v.unit);
  return `${stripHTML(v)}
  ${isLand(v) ? landCompare(v) : `<div class="panel"><div class="phead"><h2>عقارات مشابهة معروضة للبيع</h2>${evTag(v.evidence, evNote(v))}<span class="sub">${real ? `نطاق البحث: ${esc(v.tierAr)}. آخر رصد ${fdate(v.asOf)}.` : v.widened ? 'البيانات قليلة داخل المنطقة، فأضفنا مناطق مجاورة.' : ''}</span></div>
    ${spreadTiles(v.comparables, v, v.market.ppu, 'جنيه لكل ' + u)}
    ${real ? compsTableReal(v.comparables) : compsTable(v.comparables, v.unit, false)}
    <details class="more" id="adj-how"><summary><b>كيف حُسب «بعد تعديل الفروق»؟</b></summary><div class="morein">${real ? `<p class="small">نموذج الذكاء الاصطناعي يقدّر أثر كل فرق بين الإعلان وعقارك، ويعدّل السعر به. نأخذ وسيط هذه الأسعار (القيمة التي في المنتصف)، ثم متوسطه مع توقّع النموذج لعقارك.</p><p class="small" id="rate-line">${rateLine(v)}</p>` : '<p class="small">نعدّل سعر كل عقار بفروق خصائصه وموقعه عن عقارك، ونخصم منه التفاوض.</p>'}</div></details></div>`}
  ${v.rentComparables.length ? `<details class="panel fold" id="rent-comps"><summary><h2>عقارات مشابهة معروضة للإيجار (${n0(v.rentComparables.length)})</h2></summary><p class="small muted" style="margin-bottom:12px">الأرقام هنا إيجار ${v.type === 'industrial' ? 'متر الأرض' : 'المتر الواحد'} في الشهر بعد تعديل الفروق، وليست ${rentName(v)}.</p>${v.rent.ok ? spreadTiles(v.rentComparables, v, v.rent.ppuMonthly, `جنيه لكل ${u} شهريًا`) : ''}${compsTable(v.rentComparables, v.unit, true)}</details>` : real || isLand(v) ? '' : '<p class="note">لا توجد إعلانات إيجار كافية لهذا النوع.</p>'}
  ${pastHTML(v)}
  ${stepNav([2, 'السابق: التقدير'], S.review ? null : [4, 'التالي: المستندات والإرسال'])}`;
}

/* ---- الطلب: مستنداته ومعاينة المبنى، ويُحفظ في قائمة الطلبات */
const docsDone = () => { const L = E.docsFor(S.form.type); return [L.filter(d => S.req.docs[d.key]).length, L.length]; };
const STARS = [['', 'غير مقيّم'], [1, 'نجمة'], [2, 'نجمتان'], [3, '3 نجوم'], [4, '4 نجوم']];
function docsHTML() {
  const L = E.docsFor(S.form.type), n = docsDone(), I = S.req.inspect || { r: {} };
  return `<div class="panel" id="docs"><div class="phead"><h2>المستندات المطلوبة</h2><span class="chip" id="docs-n">${n[0]} من ${n[1]}</span><span class="sub">ضع علامة على ما استلمته. النقص لا يمنع الإرسال، ويظهر للجنة.</span></div>
    <div class="doclist">${L.map(d => `<label><input type="checkbox" data-doc="${d.key}"${S.req.docs[d.key] ? ' checked' : ''}><span>${esc(d.ar)}</span></label>`).join('')}</div>
    <p class="note">القائمة من <a href="${E.DOCS.url}" target="_blank" rel="noopener noreferrer">دائرة الأراضي والأملاك في دبي</a>، وتعدّلها الجهة المصرية.</p></div>
  <details class="panel fold" id="inspect"${S.req.inspect ? ' open' : ''}><summary><h2>معاينة المبنى وتصنيفه (اختياري)</h2></summary><p class="small muted" style="margin-bottom:10px">تظهر في التقرير ولا تغيّر السعر. المعايير من <a href="${E.INSPECT.url}" target="_blank" rel="noopener noreferrer">تصنيف المباني في دبي</a>.</p>
    <div class="form f4c">${E.INSPECT.items.map(x => sel('i-' + x[0], x[1], STARS, I.r[x[0]] || '')).join('')}<div class="field"><label for="i-by">اسم المعاين</label><input id="i-by" type="text" maxlength="60" autocomplete="off" value="${esc(I.by)}"></div><div class="field"><label for="i-date">تاريخ المعاينة</label><input id="i-date" type="date" value="${esc(I.date)}"></div></div></details>`;
}
function readInspect() { const r = {}; E.INSPECT.items.forEach(x => { const v = +$('#i-' + x[0]).value; if (v) r[x[0]] = v; }); const by = $('#i-by').value.trim(), date = $('#i-date').value; S.req.inspect = Object.keys(r).length || by || date ? { r, by, date } : null; }
function saveReq() {
  const v = S.result, m = v.market.methods, gap = m.length > 1 && v.evidence === 'real' ? Math.exp(Math.abs(Math.log(m[0].ppu / m[1].ppu))) - 1 : 0;
  const q = E.saveRequest({ id: S.req.id, type: v.type, districtId: v.district.id, summary: v.summary + (v.sector ? ' · ' + v.sector : ''), estimate: v.market.value, gap, letter: v.confidence.letter, form: JSON.parse(JSON.stringify(S.form)), docs: S.req.docs, inspect: S.req.inspect, pm: S.pm, user: true }, USER());
  S.req.id = q.id; return q;
}
const reqRows = () => { const n = docsDone(), I = S.req.inspect, miss = E.docsFor(S.form.type).filter(d => !S.req.docs[d.key]).map(d => d.ar); return [['المستندات', `${n[0]} من ${n[1]}${miss.length ? `. ناقص: ${miss.map(esc).join('، ')}` : ''}`]].concat(I ? [['معاينة المبنى', (E.INSPECT.items.filter(x => I.r[x[0]]).map(x => `${x[1]}: ${I.r[x[0]]} من 4`).join('، ') || 'بلا درجات') + (I.by ? ' · ' + esc(I.by) : '') + (I.date ? '، ' + fdate(I.date) : '')]] : []); };

/* ---- خطوة 4: المستندات والإرسال إلى اللجنة */
function sendHTML(v) {
  return `${stripHTML(v)}${docsHTML()}
  <div class="panel" id="send-panel"><div class="phead"><h2>أرسل الطلب إلى اللجنة</h2><span class="sub">بعد الإرسال لا تعدّله إلا إذا أعادته اللجنة إليك.</span></div>
    ${v.fieldVisit ? `<div class="callout" style="margin-bottom:12px">${ICON.warn}<div>البيانات لا تكفي للاعتماد على الرقم وحده: يُوصى بمعاينة ميدانية قبل الإرسال.</div></div>` : ''}
    <div class="form"><div class="field"><label for="s-by">اسم المقيّم</label><input id="s-by" type="text" maxlength="60" autocomplete="off" value="${esc(S.sby || '')}"></div>
      <div class="field wide"><label for="s-note">ملاحظة للجنة (اختياري)</label><input id="s-note" type="text" maxlength="300" value="${esc(S.note || '')}"></div></div>
    <div class="errors" id="s-err" role="alert" hidden style="margin-top:12px"></div></div>
  <div class="stepnav"><button type="button" class="btn primary" id="send">أرسل إلى اللجنة</button><button type="button" class="btn" data-step="3">السابق: المقارنة</button></div>`;
}

/* ---- شاشة اللجنة: طلب واحد وما يلزم للقرار فيه */
const REASONS = ['معاينة ميدانية أظهرت حالة مختلفة', 'خصائص غير مسجلة في البيانات', 'عقارات مشابهة إضافية لدى اللجنة', 'سبب آخر (يُكتب في الملاحظات)'];
const KEEP = 'اعتماد التقدير دون تعديل';
const ROLE_BTN = (role, text, cls) => `<button type="button" class="btn${cls || ''}" data-role="${role}">${text}</button>`;
const caseRows = (v, q) => { const ref = refFrozen(v), sent = q.sent; return (sent ? [['أرسله', `${esc(sent.by)}، ${ftime(sent.at)}`]].concat(sent.note ? [['ملاحظته', esc(sent.note)]] : []) : []).concat(reqRows(), [['الموثوقية', `${v.confidence.gradeAr}. ${whyTrust(v)}`]], ref ? [['القيمة المرجعية', ref.ok ? `${money(ref.value)}، ${gapText(ref)}` : 'غير متاحة لنقص أرقامها. التقدير من أسعار السوق فقط.']] : []); };
const kvList = L => `<dl class="kv">${L.map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
function compsFold(v) {
  const L = v.comparables, s = spread(L), real = v.evidence === 'real';
  return `<details class="panel fold" id="case-comps"><summary><h2>${isLand(v) ? 'الأسعار الرسمية المستخدمة' : 'العقارات المشابهة'} (${L.length}) <small class="muted">${L.length > 1 ? `من ${n0(sig3(s.min))} إلى ${n0(sig3(s.max))} جنيه/${esc(v.unit)}` : ''}</small></h2></summary>${isLand(v) ? landCompare(v) : spreadTiles(L, v, v.market.ppu, 'جنيه لكل ' + esc(v.unit)) + (real ? compsTableReal(L) : compsTable(L, v.unit, false))}</details>`;
}
function decisionHTML(v, q) {
  const m = S.dmode, edit = m === 'edit', back = m === 'back', ref = refFrozen(v), far = ref && ref.ok && ref.outside, opt = (k, t, sub) => `<label class="${m === k ? 'on' : ''}"><input type="radio" name="dmode" value="${k}"${m === k ? ' checked' : ''}><span><b>${t}</b><small>${sub}</small></span></label>`;
  return `<div class="panel" id="decision-panel"><div class="phead"><h2>ما قرار اللجنة؟</h2><span class="sub">التقدير استرشادي، والقرار للجنة.</span></div>
    ${v.fieldVisit ? `<div class="callout" style="margin-bottom:12px">${ICON.warn}<div>البيانات لا تكفي للاعتماد على الرقم وحده: يُوصى بمعاينة ميدانية قبل الاعتماد.</div></div>` : ''}${far ? `<div class="callout" id="gap-alert" style="margin-bottom:12px">${ICON.warn}<div><b>الفرق كبير بين القيمتين.</b> المرجعية ${money(ref.value)}، ${gapText(ref)}، وخارج النطاق المرجّح (${short(v.market.low)} – ${short(v.market.high)}). اكتب سبب القرار.</div></div>` : ''}
    <div class="choice three" role="radiogroup" aria-label="قرار اللجنة">${opt('keep', 'اعتماد التقدير كما هو', money(v.market.value))}${opt('edit', 'تعديل القيمة', 'بقيمة جديدة وسبب مكتوب')}${opt('back', 'إعادة الطلب للمقيّم', 'لاستكمال بيانات أو مستندات')}</div>
    <div class="form" style="margin-top:14px">${edit ? `<div class="field"><label for="d-approved">القيمة المعتمدة (جنيه)</label><input id="d-approved" type="number" min="1" step="1000" value="${Math.round(sig3(v.market.value))}"></div>${sel('d-reason', 'سبب التعديل', [['', 'اختر السبب']].concat(REASONS.map(x => [x, x])), '')}<p class="small muted" id="d-diff" style="align-self:end"></p>` : ''}
      <div class="field wide"><label for="d-notes">${back ? 'ما المطلوب من المقيّم؟' : far ? 'سبب القرار مع وجود الفرق (مطلوب)' : `ملاحظات${edit ? '' : ' (اختياري)'}`}</label><input id="d-notes" type="text" maxlength="${back ? 300 : 200}"></div></div>
    <div class="form" style="margin-top:14px"><div class="field"><label for="d-by">${back ? 'اسم عضو اللجنة' : 'اسم عضو اللجنة الذي أخذ القرار'}</label><input id="d-by" type="text" maxlength="60" autocomplete="off" value="${esc(S.dby || '')}"></div></div>
    <div class="errors" id="d-err" role="alert" hidden style="margin-top:12px"></div></div>
  <div class="stepnav"><button type="button" class="btn primary" id="d-save">${dSave()}</button><a class="btn" href="#decisions">رجوع للطلبات</a></div>`;
}
const dSave = () => S.dmode === 'back' ? 'أعد الطلب للمقيّم' : 'سجّل القرار وأصدر التقرير';
const CASE_TXT = { sent: ['warning', q => `الطلب عند اللجنة منذ ${ftime(q.sent.at)}. لا يتغير حتى تقرر فيه أو تعيده.`], back: ['warning', q => `أعادته اللجنة (${esc(q.back.by)}، ${fdate(q.back.at)}). المطلوب: ${esc(q.back.why)}`], draft: ['warning', () => 'الطلب عند المقيّم، ولم يُرسل إلى اللجنة بعد.'] };
/* طلب لم يصدر فيه قرار: اللجنة تقرر هنا، وغيرها يتابع الحالة */
function vCase(root, q) {
  if (S.req.id !== q.id || slot !== 'case' || current !== 'decisions/' + q.id) loadCase(q);
  const v = S.result, st = q.sent ? 'sent' : q.back ? 'back' : 'draft', mine = S.role === 'committee' && st === 'sent', ok = v && v.ok;
  const moved = ok && Math.abs(q.estimate / v.market.value - 1) > 5e-4 ? `<div class="callout" id="case-moved">${ICON.warn}<div>تغيّرت الأسعار بعد حفظ الطلب. كان التقدير ${money(q.estimate)}، وهو الآن ${money(v.market.value)}.</div></div>` : '';
  root.innerHTML = `<div class="stack" id="case">${ok ? stripHTML(v) : `<div class="strip"><span class="what">${esc(q.summary)}</span><span><span class="muted">التقدير وقت الحفظ</span> <b>${money(q.estimate)}</b></span></div>`}${moved}
    ${mine && ok ? '' : `<div class="panel" id="case-state"><p>${pill(CASE_TXT[st][0], E.REQ_ST[st])}</p><p style="margin-top:8px">${CASE_TXT[st][1](q)}</p>${mine ? '<p style="margin-top:8px">لا يمكن إعادة حساب هذا العقار بالأسعار الحالية.</p>' : ''}${S.role === 'appraiser' && st === 'sent' ? `<div class="actions" style="margin-top:14px"><button type="button" class="btn primary" data-new>قيّم عقارًا جديدًا</button><a class="btn" href="#decisions">كل الطلبات</a>${ROLE_BTN('committee', 'للتجربة: افتحه بصفة اللجنة')}</div>` : ''}</div>`}
    ${ok ? `<div class="panel" id="case-info"><div class="phead"><h2>${E.reqName(q.id)}: ${st === 'sent' ? 'ما أرسله المقيّم' : 'بياناته'}</h2></div>${kvList(caseRows(v, q))}</div>${compsFold(v)}${mine ? pastHTML(v) + decisionHTML(v, q) : ''}` : ''}
    ${mine && ok ? '' : `<details class="panel fold" id="track"><summary><h2>متابعة الطلب</h2></summary><ol class="track">${q.log.map(x => `<li><b>${esc(x.t)}</b><small>${ftime(x.at)} · ${esc(x.by)}</small></li>`).join('')}</ol></details>${S.role === 'appraiser' && st === 'sent' ? '' : '<div class="stepnav"><a class="btn" href="#decisions">رجوع للطلبات</a></div>'}`}</div>`;
  root.addEventListener('click', ev => { if (ev.target.closest('[data-new]')) { newValuation(); go(1); } });
  if (!mine || !ok) return;
  root.addEventListener('input', ev => { if (ev.target.id !== 'd-approved') return; const x = +ev.target.value; $('#d-diff').textContent = x > 0 ? `${n0(x)} جنيه، ${vsEst(x, v.market.value)}` : ''; $('#d-save').textContent = dSave(); });
  root.addEventListener('change', ev => { if (ev.target.name !== 'dmode') return; S.dby = $('#d-by').value; S.dmode = ev.target.value; render(); const r = $(`[name="dmode"][value="${S.dmode}"]`); if (r) r.focus(); });
  root.addEventListener('click', ev => {
    if (ev.target.id !== 'd-save') return;
    const ref = refOf(v), far = ref && ref.ok && ref.outside, edit = S.dmode === 'edit', approved = edit ? +$('#d-approved').value : v.market.value, reason = edit ? $('#d-reason').value : KEEP, notes = $('#d-notes').value.trim(), who = $('#d-by').value, err = $('#d-err');
    const bad = (t, at) => { err.textContent = t; err.hidden = false; $(at).focus(); }, AT = { by: '#d-by', why: '#d-notes', approved: '#d-approved' };
    if (S.dmode === 'back') {
      const r = E.returnRequest(q.id, { by: who, why: notes }); if (!r.ok) return bad(r.error, AT[r.field] || '#d-notes');
      S.dby = ''; saveLocal(); toast(`أُعيد ${E.reqName(q.id)} إلى المقيّم.`); location.hash = 'decisions'; return;
    }
    if (!(approved > 0)) return bad('أدخل القيمة المعتمدة كرقم أكبر من صفر.', '#d-approved');
    if (edit && approved === Math.round(sig3(v.market.value))) return bad('القيمة المكتوبة هي التقدير نفسه. غيّرها، أو اختر «اعتماد التقدير كما هو».', '#d-approved');
    if (edit && !reason) return bad('اختر سبب التعديل.', '#d-reason');
    if (edit && reason === REASONS[3] && !notes) return bad('اكتب سبب التعديل في خانة الملاحظات.', '#d-notes');
    if (far && !notes) return bad('اكتب سبب القرار، لأن القيمة المرجعية خارج النطاق المرجّح.', '#d-notes');
    if (who.trim().length < 2) return bad('أدخل اسم عضو اللجنة الذي أخذ القرار.', '#d-by');
    if (edit && (approved < v.market.low * .9999 || approved > v.market.high * 1.0001) && S.dsure !== approved) { S.dsure = approved; bad(`${n0(approved)} جنيه ${vsEst(approved, v.market.value).replace('التقدير', 'تقدير النظام')}، وخارج نطاقه (من ${short(v.market.low)} إلى ${short(v.market.high)}). راجع عدد الأصفار. لو القيمة صحيحة، اضغط الزر مرة أخرى.`, '#d-approved'); $('#d-save').textContent = 'القيمة صحيحة، سجّل القرار'; return; }
    const own = edit && reason === REASONS[3], r = E.decideRequest(q.id, { by: who, recordedBy: USER(), reference: ref && ref.ok ? Math.round(ref.value) : null, refSnap: ref ? JSON.parse(JSON.stringify(ref)) : null, type: v.type, districtId: v.district.id, summary: v.summary, estimate: v.market.value, approved, reason: own ? notes : reason, notes: own ? '' : notes, form: JSON.parse(JSON.stringify(S.form)), user: true });
    if (!r.ok) return bad(r.error, AT[r.field] || '#d-by');
    S.dby = ''; S.dsure = null; saveLocal(); toast(`سُجّل القرار في ${E.reqName(q.id)}.`); location.hash = `decisions/${r.decision.id}/report`;
  });
}
/* تقرير قرار صدر: يُفتح من ملف الطلب في أي وقت */
function vReport(root, d) {
  loadCase(E.reqOf(d), d); const v = S.result;
  if (!d.form || !v || !v.ok) { location.replace(`#decisions/${d.id}/evidence`); return; }
  root.innerHTML = `<div class="stack" id="result-host">${finishHTML(v)}</div>`;
  root.addEventListener('click', ev => {
    const id = ev.target.id;
    if (id === 'print') window.print();
    else if (id === 'to-map') { vMap.focus(v); location.hash = 'price-map'; }
    else if (id === 'new-val') { newValuation(); go(1); }
    else if (id === 'copy-report') {
      const text = reportText(v), fb = () => { $('#report-fallback').hidden = false; $('#report-text').value = text; };
      try { navigator.clipboard.writeText(text).then(() => toast('نُسخ ملخص التقرير.'), fb); } catch (e) { fb(); }
    }
  });
}

/* ---- التقرير والخريطة */
const docRows = v => { const d = S.resultDoc || {}; return [['المحافظة', d.gov], [v.evidence === 'sim' ? 'المنطقة' : 'المدينة', v.district.ar], ['الحي أو القطاع', v.sector], ['الشارع', v.street], ['الإطلالة', d.view], ['الدور', d.floor], ['سنة البناء', d.year], ['حالة المبنى', E.COND[d.cond]], ['مكان الأرض', d.land]].filter(x => x[1]); };
const reqBy = d => { const q = E.reqOf(d); return q && q.sent ? ' · قيّم العقار: ' + esc(q.sent.by) : ''; };
const PLACE_ROWS = ['المحافظة', 'المنطقة', 'المدينة', 'الحي أو القطاع', 'الشارع'];   // سطر واحد «المكان» في التقرير
// التقرير: ما تحتاجه اللجنة ظاهر، والحساب والمصادر مطوية. عند الطباعة تُفتح كلها
function reportHTML(v) {
  const ref = refFrozen(v), d = S.decision, mk = v.market, r = v.rent, s = spread(v.comparables), real = v.evidence === 'real', kv = L => `<dl class="kv">${L.map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
  return `<article class="panel report" id="report">
    <header><div><h2>تقرير تقييم عقاري استرشادي</h2><p class="small muted">${E.reqName(d.id)} · ${fdate(d.at)} ${reqBy(d)} · أخذ القرار: ${esc(d.by)}</p></div>${evTag(v.evidence, evNote(v))}</header>
    <div class="approved"><span>القيمة المعتمدة</span><b>${money(d.approved)}</b><small>${d.first ? `عُدّلت بعد اعتراض، وكانت ${money(d.first.approved)}. ${esc(d.objection.result.reason)}` : esc(d.reason) + (d.notes ? ' · ' + esc(d.notes) : '')}${d.objection && d.objection.status === 'open' ? ' · عليها اعتراض قيد المراجعة' : ''}${Math.abs(d.approved / d.estimate - 1) < .0005 ? '' : ` · ${pct(d.approved / d.estimate - 1)} عن التقدير`}</small></div>
    ${Math.abs(mk.value / d.estimate - 1) > 5e-4 ? `<p class="small" id="rep-moved">تغيّرت الأسعار بعد القرار. كان التقدير وقت القرار ${money(d.estimate)}.</p>` : ''}
    <div class="grid2 even">
      <section><h3 class="h3">العقار</h3>${kv([['النوع', `${esc(v.typeAr)}: ${esc(v.summary.split(' — ')[0])}`], ['المساحة أو الحجم', `${n0(v.units)} ${esc(v.unit)}`], ['المكان', docRows(v).filter(x => PLACE_ROWS.includes(x[0])).map(x => `<bdi>${esc(x[1])}</bdi>`).join('، ')]].concat(docRows(v).filter(x => !PLACE_ROWS.includes(x[0])).map(x => [x[0], `<bdi>${esc(x[1])}</bdi>`])))}</section>
      <section><h3 class="h3">التقدير</h3>${kv([[isLand(v) && v.mode !== 'model' ? 'السعر الرسمي' : 'القيمة السوقية', money(mk.value)], mk.fixed ? ['نوع السعر', 'سعر رسمي محدد'] : ['النطاق المرجّح (80%)', `${short(mk.low)} – ${short(mk.high)}`], [`${rentName(v)} في الشهر`, r.ok ? money(r.monthly) : 'غير متاح: لا إيجارات منشورة كافية'], ...(ref ? [['القيمة المرجعية (من التكلفة)', ref.ok ? `${money(ref.value)}${ref.status === 'approved' ? '' : ' (أولية)'}` : 'غير متاحة لنقص أرقامها']] : []), ['الموثوقية', `${v.confidence.gradeAr}. ${whyTrust(v)}`]])}</section>
      ${v.factors.length ? `<section><h3 class="h3">أهم العوامل المؤثرة</h3>${kv(topFactors(v).map(f => [esc(f.label), pct(f.pct)]))}</section>` : ''}
      <section><h3 class="h3">المصدر</h3>${kv([[isLand(v) && v.mode !== 'model' ? 'مصدر السعر' : `${s.n} عقارات مشابهة من`, v.sources.map(x => `<bdi>${esc(x.name)}</bdi>`).join('، ')], ['آخر تحديث للبيانات', fdate(v.asOf)]])}</section>
    </div>
    <section class="refsec" id="rep-docs"><h3 class="h3">المستندات والمعاينة</h3>${kv(reqRows())}</section>
    <details class="more" id="rep-more"><summary><b>تفاصيل الحساب والمصادر</b></summary><div class="morein">
    ${kv([['طريقة الحساب', mk.methods.map(m => `${esc(m.ar)} ${n0(sig3(m.ppu))}`).join(' + ') + ` جنيه/${esc(v.unit)}، بأوزان ${mk.methods.map(m => Math.round(m.weight * 100) + '%').join(' و')}`], ['سعر الوحدة', `${n0(sig3(mk.ppu))} جنيه/${esc(v.unit)}`], ...(isLand(v) && v.mode !== 'model' ? [] : [['العقارات المشابهة', `متوسط سعر الوحدة ${n0(sig3(s.avg))} جنيه، من ${n0(sig3(s.min))} إلى ${n0(sig3(s.max))}`]]), ...(real && v.comparables.some(c => c.pay) ? [['تحويل التقسيط إلى كاش', `بمعدل ${trim(v.cashRate.value)}% سنويًا (${esc(v.cashRate.name)}، ${fdate(v.cashRate.date)})`]] : []), ...(real ? [['أرقام الإعلانات', v.sources.map(x => `<bdi>${esc(x.name)}</bdi> ` + v.comparables.filter(c => c.source === x.name).map(c => `<bdi>#${esc(c.ref)}</bdi>`).join('، ')).join(' · ')]] : []), ...(r.ok ? [['حساب الإيجار', rentLine(r) || (r.ppuMonthly ? `${rentPer(v)} جنيه ${v.type === 'hotel' ? 'للغرفة' : v.type === 'industrial' ? 'لمتر الأرض' : 'للمتر'} × ${rentSize(v).replace('الأرض ', '')}` : '')], ['إيجار السنة (الشهري × 12)', money(r.annual)]] : []), ['درجة الموثوقية', `${v.confidence.gradeAr} (${v.confidence.score} من 100)`], ...(v.check ? [['سعر المتر المنشور للمقارنة', `${n0(v.check.med)} جنيه، والمعتاد ${n0(v.check.lo)} – ${n0(v.check.hi)} (${ptSrc(v.check)})`]] : [])].filter(x => x[1]))}
    ${ref ? `<section class="refsec"><h3 class="h3">القيمة المرجعية (من التكلفة)</h3>${kv([['القيمة', ref.ok ? money(ref.value) + (ref.status === 'approved' ? '' : ' (أولية)') : 'غير متاحة لنقص أرقامها']].concat(ref.ok ? [['الفرق', gapText(ref)]] : []).concat(ref.dep ? [['العمر', ageText(ref.dep)]] : []))}${usedTable(ref)}</section>` : ''}
    ${S.pm && real ? `<section class="refsec" id="rep-old"><h3 class="h3">للمقارنة: القيمة بأسعار ${fmonth(S.pm)}</h3>${oldTable(v, oldAt(v, S.pm)).replace('id="old-table"', '')}</section>` : ''}
    </div></details>
    <div class="signs"><span>المعاين</span><span>عضو اللجنة</span><span>رئيس اللجنة</span></div>
    <p class="note">${isLand(v) ? 'التقدير مبني على أسعار طرح رسمية معلنة، لا على عقود بيع بين أفراد.' : real ? 'التقدير مبني على أسعار عرض لا صفقات منفذة.' : 'الأرقام تجريبية لعرض طريقة الحساب وليست أسعار سوق.'} أداة مساعدة وليست بديلًا عن التقييم البشري المعتمد.${(S.resultDoc || {}).view || (S.resultDoc || {}).floor ? ' الإطلالة والدور للتوثيق، ولم يدخلا في القيمة السوقية. الدور يدخل في القيمة الإيجارية فقط.' : ''}</p>
  </article>`;
}
function finishHTML(v) {
  return `${reportHTML(v)}
  <div class="field noprint" id="report-fallback" hidden><label for="report-text">تعذّر النسخ التلقائي. حدّد النص وانسخه يدويًا.</label><textarea id="report-text" readonly rows="8"></textarea></div>
  <p class="small after noprint"><button type="button" class="linkbtn" id="to-map">شاهد المنطقة على خريطة الأسعار</button></p>
  <div class="stepnav"><button type="button" class="btn primary" id="print">اطبع التقرير أو احفظه PDF</button><button type="button" class="btn" id="copy-report">انسخ ملخص التقرير</button>${S.role === 'appraiser' ? '<button type="button" class="btn" id="new-val">قيّم عقارًا جديدًا</button>' : ''}<a class="btn" href="#decisions/${S.decision.id}">ملف الطلب</a></div>`;
}
function reportText(v) {
  const real = v.evidence === 'real', d = S.decision;
  const L = [`مُقيِّم — ملخص تقدير استرشادي (${isLand(v) ? 'مبني على أسعار طرح رسمية معلنة، لا عقود بيع بين أفراد' : real ? 'مبني على إعلانات بيع فعلية: أسعار عرض لا صفقات منفذة' : 'أرقام تجريبية لعرض طريقة الحساب: ليست أسعار سوق'})`, `العقار: ${v.summary}`].concat(docRows(v).map(x => `${x[0]}: ${x[1]}`));
  if (d) L.push(`القيمة المعتمدة: ${money(d.approved)} (${E.reqName(d.id)}، ${fdate(d.at)}، ${d.by}). السبب: ${d.reason}${d.notes ? ' — ' + d.notes : ''}`);
  L.push(`${isLand(v) && v.mode !== 'model' ? 'السعر الرسمي المنشور' : 'القيمة السوقية الاسترشادية'}: ${money(v.market.value)} (النطاق ${money(v.market.low)} – ${money(v.market.high)})`);
  const ref = refFrozen(v);
  if (ref) L.push(ref.ok ? `القيمة المرجعية من التكلفة: ${money(ref.value)}${ref.status === 'approved' ? '' : ' (أولية)'}. المصادر: ${ref.used.map(x => `${x.need} ${refVal(x)} (${x.source}، ${x.seen ? 'اطُّلع عليه ' : ''}${fdate(x.date)})`).join('؛ ')}` : `القيمة المرجعية: غير متاحة. ناقص: ${ref.ask.map(a => a.text).concat(ref.need.map(x => x.need)).join('، ')}`);
  if (v.rent.ok) L.push(`القيمة الإيجارية الاسترشادية، ${rentName(v)} في الشهر: ${money(v.rent.monthly)}${v.rent.low == null ? '' : ` (النطاق ${money(v.rent.low / 12)} – ${money(v.rent.high / 12)})`}`);
  L.push(`الموثوقية: ${v.confidence.gradeAr} (${v.confidence.score} من 100)${v.fieldVisit ? ' — يُوصى بمعاينة ميدانية' : ''}`, 'أهم العوامل: ' + v.factors.slice(0, 4).map(f => `${f.label} ${(f.pct >= 0 ? '+' : '−') + Math.abs(f.pct * 100).toFixed(1)}%`).join('، '), 'طرق التقييم: ' + v.market.methods.filter(m => m.weight).map(m => `${m.ar} ${money(m.value)} (${Math.round(m.weight * 100)}%)`).join('، '), real ? 'العقارات المشابهة (المنصة #رقم الإعلان): ' + v.comparables.map(c => c.source + ' #' + c.ref).join('، ') : `العقارات المشابهة: ${v.comparables.length} | المصادر: ${v.sources.map(s => s.name).join('، ')}`, isLand(v) ? 'مصدر البيانات: ' + v.sources.map(s => `${s.name}، ${s.via}، ${s.url}`).join('؛ ') : real ? `مصدر البيانات: ${DS.dataset} (${DS.host})، رخصة ${DS.license}` : 'مصدر البيانات: سجلات تجريبية', `تاريخ لقطة البيانات: ${fdate(v.asOf)}`, 'هذا التقدير أداة مساعدة وليس بديلًا عن التقييم البشري المعتمد.');
  return L.join('\n');
}
function vValuation(root, arg) {
  const stepArg = +arg || 1;
  const step = Math.min(Math.max(1, stepArg || 1), reach()), v = S.result;
  if (stepArg > step) history.replaceState(null, '', '#valuation' + (step > 1 ? '/' + step : ''));
  root.innerHTML = reviewBar() + backBar() + stepperHTML(step) + (step === 1 ? `<div class="panel" id="form-panel">${adBox()}<div id="form-host">${formHTML()}</div></div>` : `<div class="stack" id="result-host">${step === 2 ? estimateHTML(v) : step === 3 ? compareHTML(v) : sendHTML(v)}</div>`);
  const sp = $('.stepper', root), on = $('.stepper .on', root); if (on && sp.scrollWidth > sp.clientWidth) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  root.addEventListener('click', ev => { const b = ev.target.closest('[data-step]'); if (b && !b.disabled) go(+b.dataset.step); });
  root.addEventListener('click', ev => {
    const id = ev.target.id; if (id !== 'rv-save' && id !== 'rv-cancel') return;
    const key = S.review, d = E.state.decisions.find(x => x.id === key);
    if (id === 'rv-save' && d && d.objection && d.objection.status === 'open') { d.objection.re = { estimate: v.market.value, summary: v.summary, changes: formChanges(d.form, S.form), form: JSON.parse(JSON.stringify(S.form)) }; d.objection.fresh = true; E.log('إعادة حساب بعد اعتراض', `${E.reqName(key)}: ${money(v.market.value)}`, USER()); saveLocal(); }
    newValuation(); location.hash = 'decisions/' + key;
  });
  if (step === 1) { wireForm(); wireAd(); return; }
  if (v.ok && !S.review) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'req-save'; b.textContent = 'احفظ الطلب وأكمل لاحقًا'; $('.stepnav', root).append(b); }
  root.addEventListener('change', ev => {
    const k = ev.target.dataset.doc, ins = ev.target.closest('#inspect'); if (!k && !ins) return;
    if (k) { S.req.docs[k] = ev.target.checked; const n = docsDone(); $('#docs-n').textContent = `${n[0]} من ${n[1]}`; } else readInspect();
    if (S.req.id) { saveReq(); saveLocal(); }
  });
  root.addEventListener('change', ev => { if (ev.target.id === 'pm-month') { S.pm = ev.target.value; render(); const r = $('#pm-month'); if (r) r.focus(); } });
  root.addEventListener('click', ev => { const b = ev.target.closest('[data-seg="pmode"] button'); if (!b) return; const M = oldMonths(v); S.pm = b.dataset.v === 'old' ? M.find(m => (PREV && m === ymOf(PREV.real.stats.dateMax)) || E.oldMarket(v).some(p => p.month === m)) || M[0] || '' : ''; render(); const r = $(`[data-seg="pmode"] [data-v="${b.dataset.v}"]`); if (r) r.focus(); });
  root.addEventListener('input', ev => { if (ev.target.id === 's-by') { S.sby = ev.target.value; $('#s-err').hidden = true; } else if (ev.target.id === 's-note') S.note = ev.target.value; });
  root.addEventListener('click', ev => {
    const fc = ev.target.closest('[data-focus]'), id = ev.target.id;
    if (fc) { S.focus = fc.dataset.focus; go(1); return; }
    if (ev.target.closest('[data-rentmap]')) { Object.assign(S.map, { type: 'residential', kind: 'rent', gov: v.district.gov || E.D[v.district.id].gov, city: v.district.id, place: '', rplace: v.rent.where !== E.D[v.district.id].ar ? v.rent.where : '' }); return; }
    const nd = ev.target.closest('[data-need]'); if (nd) { S.refOpen = nd.dataset.need; location.hash = 'sources/refs'; return; }
    if (id === 'send') {
      const q = saveReq(), r = E.sendRequest(q.id, { by: $('#s-by').value, note: $('#s-note').value }); saveLocal();
      if (!r.ok) { const e = $('#s-err'); e.textContent = r.error; e.hidden = false; $('#s-by').focus(); return; }
      toast(`أُرسل ${E.reqName(q.id)} إلى اللجنة.`); newValuation(); location.hash = 'decisions/' + q.id;
    } else if (id === 'req-save') { const q = saveReq(); saveLocal(); toast(`حُفظ ${E.reqName(q.id)}. أكمله من هنا في أي وقت.`); newValuation(); location.hash = 'decisions'; }
  });
}
function wireForm() {
  const fh = $('#form-host');
  const reForm = () => { fh.innerHTML = formHTML(); aiHints(); };
  // أي تعديل يقفل الخطوات التالية حتى يُعاد الحساب، فلا تُعرض نتيجة قديمة لبيانات جديدة
  const dirty = () => { if (S.dirty) return; S.dirty = true; $$('.stepper [data-step]').forEach(b => { if (+b.dataset.step > 1) b.disabled = true; }); };
  if (S.focus) { const el = $('#' + S.focus); S.focus = null; if (el) { const d = el.closest('details'); if (d) d.open = true; el.scrollIntoView({ block: 'center' }); el.focus(); } }
  fh.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-seg="ftype"] button');
    if (b) { readForm(); const t = b.dataset.v, cur = E.D[S.form.districtId]; S.form = Object.assign(S.form, { type: t, units: DEF[t].units, f: Object.assign({}, DEF[t].f) }, t === 'land' ? (E.landCities.some(c => c.id === cur.id) ? { pocketId: null } : { gov: 'القاهرة', districtId: 'rnc', pocketId: null }) : E.TYPES[t].real ? (cur.real ? {} : { gov: 'القاهرة', districtId: 'rnc', pocketId: Z5 }) : (cur.real || cur.landOnly ? { gov: 'القاهرة', districtId: 'nc', pocketId: 'nc-0' } : {})); delete S.form._xy; delete S.form._exclude; S.formErrors = null; reForm(); dirty(); return; }
    if (ev.target.id === 'f-reset') { S.form = FORM0(); S.form.doc = SAMPLE_DOC(); S.formErrors = null; reForm(); dirty(); return; }
    if (ev.target.id === 'photo-run') {
      const st = $('#photo-status'), file = $('#f-photo').files[0];
      if (!file) { st.textContent = 'اختر صورة أولًا من حقل الملف.'; return; }
      if (!AI.sample || !AI.images) { st.textContent = 'تحليل الصور يعمل عند فتح الصفحة داخل Claude مع إتاحة النموذج؛ غير متاح في هذا العرض. اختر مستوى التشطيب يدويًا.'; return; }
      st.textContent = 'جارٍ تحليل الصورة…';
      try {
        const j = await askJson('أنت تساعد معاينًا عقاريًا. من الصورة قدّر مستوى التشطيب: 0 بدون تشطيب، 1 نصف تشطيب، 2 تشطيب كامل، 3 تشطيب فاخر. أعد JSON فقط بهذا الشكل: {"finish": رقم أو null, "notes": "جملة عربية قصيرة تصف ما يظهر"}. إن لم تكن الصورة لعقار من الداخل فاجعل finish تساوي null.', { images: [file], cache: false });
        const fin = Number.isInteger(j.finish) && j.finish >= 0 && j.finish <= 3 ? j.finish : null, fs = $('#f-finish');
        if (fin == null) { st.textContent = 'لم يتمكن النموذج من تحديد مستوى التشطيب من هذه الصورة. ' + String(j.notes || '').slice(0, 160); return; }
        if (fs) fs.value = String(E.TYPES[S.form.type].real ? fin : Math.min(fin, fs.options.length - 1));
        st.textContent = `اقتراح من تحليل الصورة: ${E.FINISH[fin]}. ${String(j.notes || '').slice(0, 160)} راجِع الاقتراح قبل الحساب.`; dirty();
        E.log('تحليل صورة معاينة', `اقتراح مستوى التشطيب: ${E.FINISH[fin]}`, USER());
      } catch (e) { st.textContent = 'تعذّر تحليل الصورة الآن. اختر مستوى التشطيب يدويًا أو أعد المحاولة لاحقًا.'; }
    }
  });
  fh.addEventListener('toggle', ev => { if (ev.target.id === 'f-more') S.more = ev.target.open; }, true);
  fh.addEventListener('input', ev => { if (ev.target.id === 'f-photo') return; readForm(); dirty(); });
  fh.addEventListener('change', ev => {
    const id = ev.target.id;
    if (id === 'f-photo') { $('#photo-name').textContent = ev.target.files[0] ? ev.target.files[0].name : 'لم تُختر صورة'; return; }
    if (id === 'f-completion' || id === 'f-usage' && S.form.type === 'residential' || id === 'f-sector') { readForm(); dirty(); reForm(); const el = $('#' + id); if (el) el.focus(); return; }
    if (id !== 'f-gov' && id !== 'f-district') return;
    readForm(); dirty();
    if (id === 'f-gov') S.form.districtId = (S.form.type === 'land' ? E.landCities : E.TYPES[S.form.type].real ? E.cities : E.districts).find(d => d.gov === S.form.gov).id;
    S.form.pocketId = null; if (S.form.doc) S.form.doc.land = ''; delete S.form._xy; reForm(); const el = $('#' + id); if (el) el.focus();
  });
  fh.addEventListener('submit', ev => { ev.preventDefault(); readForm(); compute(true); if (S.formErrors) { reForm(); const er = $('.errors', fh); let first = null; S.formErrors.forEach(t => { const e = $(/سنة البناء/.test(t) ? '#f-dyear' : /مساحة|المساحة|الغرف/.test(t) ? '#f-units' : '#none', fh); if (!e) return; e.setAttribute('aria-invalid', 'true'); e.insertAdjacentHTML('afterend', `<small class="ferr">${esc(t)}</small>`); first = first || e; }); if (first) { first.focus({ preventScroll: true }); if (er) er.hidden = true; } (first || er).scrollIntoView({ block: 'center' }); return; } go(2); });
  aiHints();
}

/* ==================== خريطة الأسعار ==================== */
/* ==================== اختبار الدقة ==================== */
const TEMPLATE = ['نوع العقار', 'المدينة', 'الحي أو الكمبوند', 'المساحة', 'الغرف', 'الحمّامات', 'التشطيب', 'القيمة', 'أساس القيمة', 'المصدر'].join('\t');
const BASIS = { deal: 'صفقة أو تقييم', ask: 'سعر عرض', rent: 'إيجار شهري' };
const p1 = x => (x * 100).toFixed(1) + '%';
const errList = L => L.slice(0, 8).map(e => `السطر ${e.line}: ${esc(e.why)}`).join('<br>') + (L.length > 8 ? `<br>و${L.length - 8} أسطر أخرى` : '');
// كل الأرقام هنا «في كل مليون جنيه» حتى تُقرأ كفلوس لا كنسبة. مثال: 0.116 = 116 ألف في كل مليون
const perM = x => `${n0(Math.round(x * 1000))} ألف`, midOf = v => { v = v.slice().sort((x, y) => x - y); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; };
const SIZES = [['صغير', 'أقل من 100 ألف في كل مليون', e => e <= .1], ['متوسط', 'من 100 إلى 200 ألف في كل مليون', e => e > .1 && e <= .2], ['كبير', 'أكثر من 200 ألف في كل مليون', e => e > .2]];
const adsN = n => n === 1 ? 'إعلان واحد' : n === 2 ? 'إعلانان' : n < 11 ? n + ' إعلانات' : n0(n) + ' إعلانًا', gapMoney = x => { const d = x.est - x.value; return Math.abs(d / x.value) < .005 ? 'نفس السعر تقريبًا' : `${d > 0 ? 'أعلى' : 'أقل'} بـ${short(Math.abs(d))}`; };
function splitBar(items, noun) {
  const G = SIZES.map(z => items.filter(x => z[2](Math.abs(x.err))).length), N = items.length;
  return `<div class="sbar" role="img" aria-label="${SIZES.map((z, i) => `فرق ${z[0]}: ${G[i]} من ${N}`).join('، ')}">${G.map((n, i) => n ? `<i class="s${i}" style="flex:${n}"></i>` : '').join('')}</div>
    <ul class="skey">${SIZES.map((z, i) => `<li><i class="s${i}" aria-hidden="true"></i><span><b>${G[i]} ${noun}: فرق ${z[0]}</b><small>${z[1]}</small></span></li>`).join('')}</ul>`;
}
function testOutHTML() {
  const T = S.test, o = T.out; if (!o) return '';
  const ok = o.items.filter(x => x.ok), real = ok.filter(x => E.TYPES[x.input.type].real), sim = ok.filter(x => !E.TYPES[x.input.type].real);
  const box = L => L.length ? `${splitBar(L, 'من ' + L.length)}<p>الفرق المعتاد: <b>${perM(midOf(L.map(x => Math.abs(x.err))))}</b> في كل مليون جنيه.</p>` : '';
  return `<div class="stack" style="margin-top:16px">${T.sample ? '<p class="note">هذه إعلانات من اختبارنا نحن. استبدلها بعقارات تعرف قيمتها.</p>' : ''}
    ${box(real)}${sim.length ? `<p class="note">${evTag('sim')} الأنواع غير السكنية أرقامها تجريبية، فالنتيجة لا تقيس الدقة على السوق.</p>${box(sim)}` : ''}
    ${real.length && real.length < 30 ? `<p class="note"><b>عينة صغيرة.</b> ${real.length} عقارًا لا تكفي للحكم. استهدف 30 فأكثر لكل نوع.</p>` : ''}
    ${o.errors.length ? `<div class="errors">${errList(o.errors)}</div>` : ''}
    <div class="scroll"><table class="tbl cards"><thead><tr><th>العقار</th><th class="n">القيمة التي تعرفها</th><th class="n">تقدير النظام</th><th>الفرق</th></tr></thead><tbody>${o.items.map(x => x.ok ? `<tr><td data-l="العقار"><span>${esc(x.summary)}${x.sector ? ' · <bdi>' + esc(x.sector) + '</bdi>' : ''}<br><small class="muted">${BASIS[x.basis]}${x.source ? ' · <bdi>' + esc(x.source) + '</bdi>' : ''}${x.zoneMissed ? ' · الحي غير معرّف لدينا، فاستُخدمت المدينة كلها' : ''}</small></span></td><td class="n" data-l="القيمة التي تعرفها">${short(x.value)}</td><td class="n" data-l="تقدير النظام">${short(x.est)}</td><td data-l="الفرق"><b>${gapMoney(x)}</b></td></tr>` : `<tr><td data-l="العقار">${x.summary ? esc(x.summary) : 'السطر ' + x.line}</td><td colspan="3" class="muted">${esc(x.why)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
/* ---- للمتخصص: الطرق الأربع، ومعيار IAAO، والمدن، والأنواع */
function methodsHTML() {
  const M = METHODS, B = EXT && EXT.base; if (!M) return '';
  const row = (t, s, a, b, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td data-l="الطريقة"><span>${t}<br><small class="muted">${s}</small></span></td><td class="n" data-l="على إعلاناتنا"><b>${p1(a)}</b></td>${B ? `<td class="n" data-l="على موقع آخر"><b>${p1(b)}</b></td>` : ''}</tr>`;
  return `<section id="acc-ai"><h3 class="h3">هل أفاد الذكاء الاصطناعي؟</h3><p class="small muted">الفرق المعتاد لكل طريقة على الإعلانات نفسها. الأقل أفضل.</p>
    <div class="scroll"><table class="tbl cards"><thead><tr><th>الطريقة</th><th class="n">على إعلاناتنا (${n0(M.n)})</th>${B ? `<th class="n">على موقع آخر (${n0(EXT.all.n)})</th>` : ''}</tr></thead><tbody>
      ${row('سعر المتر المعتاد في المدينة × المساحة', 'بلا ذكاء اصطناعي', M.city.mdape, B && B.city)}
      ${row('العقارات المشابهة', 'النموذج يعدّل فروقها فقط', M.comps.mdape, B && B.comps)}
      ${row('توقّع النموذج وحده', 'بلا عقارات يراجعها المقيّم', M.model.mdape, B && B.model)}
      ${row('المستخدم في مُقيِّم: متوسط النموذج والعقارات المشابهة', 'قريب من النموذج وحده، ومعه إعلانات يراجعها المقيّم', M.both.mdape, B && B.both, 'ours')}</tbody></table></div>
    <p class="note">كل إعلان قدّره نموذج لم يره، والاختبار مكرر ${M.reps} مرات بتقسيم مختلف، فيختلف قليلًا عن نتيجة أعلى الشاشة. التحسن أولي وعلى أسعار عرض.</p></section>`;
}
function qualityHTML() {
  const I = E.IAAO, deals = S.test.out && !S.test.sample ? E.qualityDeals(S.test.out.items) : [], a = E.qualityAsk().all;
  const rows = (q, t) => { const L = [['المستوى', 'هل التقدير قريب من السعر في المعتاد؟', Math.round(q.ratio * 100) + '%', 'من 90% إلى 110%', q.ratio >= .9 && q.ratio <= 1.1], ['التشتت <bdi>(COD)</bdi>', 'هل الفرق متقارب بين عقار وآخر؟', q.cod.toFixed(1), `${I.cod[t]} أو أقل`, q.cod <= I.cod[t]], ['العدالة <bdi>(PRD)</bdi>', 'هل يعامل الغالي والرخيص بالطريقة نفسها؟', q.prd.toFixed(3), `من ${I.prd[0]} إلى ${I.prd[1]}`, q.prd >= I.prd[0] && q.prd <= I.prd[1]]];
    return L.map(x => `<tr><td data-l="المقياس"><span>${x[0]}<br><small class="muted">${x[1]}</small></span></td><td class="n" data-l="نتيجتنا"><b>${x[2]}</b></td><td data-l="المطلوب">${x[3]}</td><td data-l="الخلاصة">${x[4] ? 'وصلنا' : 'لم نصل بعد'}</td></tr>`).join(''); };
  const table = (id, q, t) => q.ok ? `<div class="scroll"><table class="tbl cards" id="${id}"><thead><tr><th>المقياس</th><th class="n">نتيجتنا</th><th>المطلوب</th><th>الخلاصة</th></tr></thead><tbody>${rows(q, t)}</tbody></table></div>` : `<p class="muted small">${q.n} فقط، ولا تُحسب لأقل من 5.</p>`;
  return `<section id="acc-quality"><h3 class="h3">هل يصلح لحساب الضريبة؟ ليس بعد</h3><p class="small muted">المعيار الدولي <a href="${I.url}" target="_blank" rel="noopener noreferrer"><bdi>IAAO</bdi></a> يقيس ثلاثة أشياء. قسناها على ${a.n} إعلانًا سكنيًا، والمعيار مصمم لأسعار بيع تمت، فالنتيجة أولية.</p>${table('q-ask', a, 'residential')}
    ${deals.length ? deals.map(d => `<h3 class="h3" style="margin-top:14px">على أسعار البيع التي أدخلتها: ${esc(d.ar)} (${d.n})</h3>${table('q-deals-' + d.type, d, d.type)}`).join('') : '<p class="note" id="q-none">لإعادة القياس على بيع حقيقي: الصق أسعار بيع تمت في «اختبر بنفسك»، واكتب في «أساس القيمة»: صفقة.</p>'}</section>`;
}
function vAccuracy(root) {
  const T = S.test, X = EXT, cityAr = id => E.D[id] ? E.D[id].ar : id, maxE = X ? Math.max.apply(null, X.byCity.map(c => c.mdape)) : 1, GR = { A: 'عالية', B: 'جيدة', C: 'متوسطة', D: 'ضعيفة' };
  const hb = (l, c) => `<div class="hbar"><span>${esc(l)} <small class="muted">(${n0(c.n)})</small></span><span class="trk"><i style="width:${(c.mdape / maxE * 100).toFixed(1)}%"></i></span><b>${p1(c.mdape)}</b></div>`;
  root.innerHTML = `
  <div class="panel" id="acc-main"><div class="phead"><h2>هل أعتمد على رقم النظام؟</h2></div>
    <p class="answer"><b>كبداية نعم، كقيمة نهائية لا.</b> راجع العقارات المشابهة، واللجنة هي التي تقرر.</p><div id="acc-top"><p class="muted">جارٍ الحساب…</p></div></div>
  <div class="panel" id="acc-when"><div class="phead"><h2>متى يكون الرقم أقرب؟</h2><span class="sub">الفرق المعتاد في كل مليون جنيه. الأقصر أفضل.</span></div><div id="acc-when-in"></div></div>
  <details class="panel fold" id="acc-ex"><summary><h2>ثلاثة أمثلة من الاختبار</h2></summary><p class="small muted" style="margin-bottom:10px">عقار من منتصف كل مجموعة، ولم نخترها باليد.</p><div id="acc-ex-in"></div></details>
  <details class="panel fold" id="acc-test"${T.out || T.text ? ' open' : ''}><summary><h2>اختبر بنفسك على عقارات تعرف قيمتها</h2></summary><p class="small muted" style="margin-bottom:10px">الصق جدولًا من Excel: صف لكل عقار، والصف الأول عناوين الأعمدة.</p>
    <div class="field"><label for="kv-text">جدول العقارات</label><textarea id="kv-text" rows="5" dir="auto" placeholder="${esc(TEMPLATE.replace(/\t/g, ' | '))}">${esc(T.text)}</textarea></div>
    <div class="actions" style="margin-top:10px"><button type="button" class="btn primary" id="kv-run">قارن</button><input id="kv-file" type="file" accept=".csv,.tsv,.txt,text/csv" class="vh"><label for="kv-file" class="btn">ارفع ملف CSV</label><button type="button" class="btn" id="kv-tpl">انسخ عناوين الأعمدة</button><button type="button" class="btn" id="kv-sample">جرّب بعينة جاهزة</button></div>
    <p class="note">«القيمة» إجمالي العقار بالجنيه، أو الإيجار الشهري. «أساس القيمة»: صفقة، مزاد، تقييم معتمد، سعر عرض، أو إيجار شهري. لا تُدخل أسماء ملاك أو أرقام هواتف. الجدول يبقى في متصفحك.</p>
    <div id="kv-out" aria-live="polite">${testOutHTML()}</div></details>
  <details class="panel fold" id="acc-more"><summary><h2>تفاصيل للمتخصص</h2></summary><div class="stack calc">
    <p class="small muted">«الفرق المعتاد» هنا نسبة من السعر: نصف العقارات فرقها أقل منه ونصفها أكثر (وسيط الخطأ المطلق).</p>
    ${methodsHTML()}<div id="q-host"><p class="muted">جارٍ الحساب…</p></div>
    ${X ? `<section id="acc-ext"><h3 class="h3">النتيجة على موقع آخر</h3><div class="grid2 even"><div><p class="small muted" style="margin-bottom:8px">حسب المدينة. بين القوسين عدد الإعلانات.</p><div class="hbars">${X.byCity.map(c => hb(cityAr(c.id), c)).join('')}</div></div>
      <div><p class="small muted" style="margin-bottom:8px">حسب الموثوقية المكتوبة بجوار التقدير.</p><div class="hbars">${X.byLetter.map(c => hb('موثوقية ' + GR[c.id], c)).join('')}</div>
      <p class="note">المصدر: <a href="${esc(X.url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(X.source)}</bdi></a> على ${esc(X.host)}، رخصة <bdi>${esc(X.license)}</bdi>، ${fmonth(X.collected)}. إعلاناته أقدم من بياناتنا بأكثر من سنة، فقد يكون جزء من الفرق تغيّرًا في الأسعار. استُخدم للاختبار فقط.</p></div></div></section>` : ''}
    <section id="acc-in"><h3 class="h3">كل نوع عقار</h3><p class="small muted" style="margin-bottom:8px">أرقام الأنواع التجريبية تختبر طريقة الحساب فقط، لا السوق.</p><div id="acc-table"><p class="muted">جارٍ الحساب…</p></div></section></div></details>`;
  const ta = $('#kv-text', root), out = $('#kv-out', root), show = () => { out.innerHTML = testOutHTML(); const q = $('#q-host', root); if (q) q.innerHTML = qualityHTML(); };
  const run = () => {
    T.text = ta.value; T.sample = false; const k = E.parseKnown(T.text);
    if (!k.rows.length) { T.out = null; out.innerHTML = `<div class="errors" role="alert" style="margin-top:12px">${k.errors.length ? errList(k.errors) : 'الجدول فارغ. الصق صفًا واحدًا على الأقل تحت عناوين الأعمدة.'}</div>`; return; }
    T.out = Object.assign(E.scoreKnown(k.rows), { errors: k.errors }); saveLocal(); show();
  };
  ta.addEventListener('change', () => { T.text = ta.value; saveLocal(); });
  $('#kv-run', root).addEventListener('click', run);
  $('#kv-sample', root).addEventListener('click', () => { T.sample = true; T.out = Object.assign(E.scoreKnown(E.real.holdoutSample(12)), { errors: [] }); show(); });
  $('#kv-tpl', root).addEventListener('click', () => { const fb = () => { ta.value = TEMPLATE + '\n' + ta.value; T.text = ta.value; toast('أُضيفت العناوين إلى الحقل.'); }; try { navigator.clipboard.writeText(TEMPLATE).then(() => toast('نُسخت العناوين. الصقها في أول صف في Excel.'), fb); } catch (e) { fb(); } });
  $('#kv-file', root).addEventListener('change', ev => { const file = ev.target.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => { ta.value = String(r.result).replace(/^﻿/, ''); run(); ev.target.value = ''; }; r.onerror = () => toast('تعذّرت قراءة الملف.'); r.readAsText(file); });
  setTimeout(() => {
    const ev = E.evaluate(), tb = $('#acc-table'); if (!tb || !root.isConnected) return; const rl = ev.real;
    const its = E.scoreKnown(E.real.holdoutSample(1e4).map(x => Object.assign({ noCheck: true, anyPlace: true }, x))).items.filter(x => x.ok);
    $('#acc-top').innerHTML = `<p>أخفينا عن النظام أسعار <b>${adsN(its.length)}</b> لوحدات سكنية، ثم طلبنا منه تقديرها وقارنّا:</p>${splitBar(its, 'إعلانًا')}
      <p class="note">المقارنة بأسعار معلنة يطلبها البائع، وليست أسعار بيع تمت.${X ? ` وعلى ${n0(X.all.n)} إعلان من موقع آخر، الفرق المعتاد ${perM(X.all.mdape)} في كل مليون، مقابل ${perM(rl.mdape)} على إعلاناتنا.` : ''}</p>`;
    const pick = SIZES.map(z => { const L = its.filter(x => z[2](Math.abs(x.err))).sort((x, y) => Math.abs(x.err) - Math.abs(y.err)); return [z, L[L.length >> 1]]; }).filter(x => x[1]);
    $('#acc-ex-in').innerHTML = `<table class="tbl cards" id="ex-table"><thead><tr><th>العقار</th><th class="n">السعر في الإعلان</th><th class="n">تقدير النظام</th><th>الفرق</th></tr></thead><tbody>${pick.map(([z, x]) => `<tr><td data-l="العقار"><span>${esc(x.summary.replace(/\s*—\s*/g, '، '))}${x.sector && !x.summary.endsWith(x.sector) ? '، <bdi>' + esc(x.sector) + '</bdi>' : ''}<br><small class="muted"><bdi>${esc(x.source)}</bdi></small></span></td><td class="n" data-l="السعر في الإعلان">${short(x.value)}</td><td class="n" data-l="تقدير النظام">${short(x.est)}</td><td data-l="الفرق"><span><b>${gapMoney(x)}</b><br><small class="muted">فرق ${z[0]}</small></span></td></tr>`).join('')}</tbody></table>`;
    const TT = { 1: 'عندنا إعلانات مشابهة في الحي نفسه', 2: 'الإعلانات المشابهة من المدينة كلها', 3: 'إعلانات المدينة قليلة، فأخذنا من مدن قريبة السعر' }, tiers = rl.byTier.filter(t => t.n), mx = Math.max.apply(null, tiers.map(t => t.mdape));
    $('#acc-when-in').innerHTML = `<div class="hbars wide">${tiers.map(t => `<div class="hbar"><span>${TT[t.tier]} <small class="muted">(${adsN(t.n)})</small></span><span class="trk"><i style="width:${(t.mdape / mx * 100).toFixed(1)}%"></i></span><b>${perM(t.mdape)}</b></div>`).join('')}</div><p class="note">كلما حددت الحي كان الرقم أقرب. وكلمة «الموثوقية» بجوار كل تقدير تدلّك على حالته.</p>`;
    $('#q-host').innerHTML = qualityHTML();
    const cell = x => x ? `<td class="n">${p1(x.mdape)}</td><td class="n">${Math.round(x.within20 * 100)} من 100</td><td class="n">${x.n}</td>` : '<td class="n">—</td><td class="n">—</td><td class="n">—</td>';
    tb.innerHTML = `<div class="scroll"><table class="tbl"><thead><tr><th>النوع</th><th>القيمة</th><th class="n">الفرق المعتاد</th><th class="n">فرقها أقل من 20%</th><th class="n">العدد</th></tr></thead><tbody>${Object.keys(ev.byType).map(t => E.TYPES[t].real
      ? `<tr class="ours"><td>${E.TYPES[t].ar}</td><td>بيع</td>${cell(rl)}</tr>`
      : `<tr><td rowspan="2">${E.TYPES[t].ar}<br><small class="muted">بيانات تجريبية</small></td><td>بيع</td>${cell(ev.byType[t].sale)}</tr><tr><td>إيجار</td>${cell(ev.byType[t].rent)}</tr>`).join('')}</tbody></table></div>`;
  }, 30);
}

/* ==================== قراءة نص إعلان ==================== */
/* ---- تعبئة النموذج من نص إعلان */
const SAMPLE_AD = 'شقة للبيع في التجمع الخامس داخل كمبوند، مساحة 165 متر، 3 غرف و2 حمام، تشطيب فاخر، استلام فوري. السعر 11.5 مليون جنيه بمقدم 20% وتقسيط على 6 سنوات.';
const adBox = () => `<details class="more" id="ad-box"${S.parsed ? ' open' : ''}><summary><b>عندك نص إعلان؟ الصقه لتعبئة البيانات</b><span class="now">اختياري</span></summary><div class="adin"><div class="field"><label for="ad-text">نص الإعلان</label><textarea id="ad-text" rows="3" placeholder="${esc(SAMPLE_AD)}">${esc(S.adText)}</textarea></div>
  <div class="actions"><button class="btn sm primary" type="button" id="ad-rules">اقرأ الإعلان</button><button class="btn sm" type="button" id="ad-llm" data-ai="text" hidden>اقرأه بالنموذج اللغوي</button><button class="btn sm" type="button" id="ad-sample">جرّب بإعلان جاهز</button><span class="small muted" id="ad-status" role="status"></span></div><div id="ad-out">${parsedHTML()}</div></div></details>`;
function parsedHTML() {
  const p = S.parsed; if (!p) return '';
  if (!p.found.length) return '<p class="note">لم يُستخرج شيء من النص. تأكد أن الإعلان يذكر النوع والمساحة والسعر.</p>';
  const ready = p.type && p.districtId && p.units;
  return `<p class="small muted" style="margin-top:12px">طريقة الاستخراج: ${esc(S.parsedBy)}</p><div class="found">${p.found.map(f => `<div><span>${esc(f.label)}</span><b>${esc(f.value)}</b></div>`).join('')}</div><div class="actions" style="margin-top:12px"><button class="btn sm primary" type="button" id="ad-use"${ready ? '' : ' disabled'}>املأ النموذج بهذه البيانات</button>${ready ? '' : '<span class="small muted">يلزم استخراج النوع والمدينة أو المنطقة والمساحة على الأقل.</span>'}</div>`;
}
function fromLlm(j) {
  const out = { type: E.TYPES[j.type] ? j.type : null, f: {}, found: [] }, hit = (l, v) => out.found.push({ label: l, value: String(v) }), num = v => (typeof v === 'number' && isFinite(v)) ? v : null;
  const real = out.type && E.TYPES[out.type].real, d = E.D[j.districtId];
  if (out.type) { const u = Number.isInteger(j.usageIndex) && E.USAGE[out.type][j.usageIndex] ? j.usageIndex : 0; out.f.usage = u; hit('نوع العقار', E.TYPES[out.type].ar + ' — ' + E.USAGE[out.type][u]); }
  if (num(j.area) > 0) { out.units = num(j.area); hit('المساحة', out.units + ' م²'); }
  if (d && (out.type === 'land' ? E.landCities.some(c => c.id === d.id) : !!d.real === !!real)) { out.districtId = d.id; hit(real ? 'المدينة' : 'المنطقة', d.ar); }
  if (real) {
    if (num(j.bedrooms) != null && j.bedrooms >= 0 && j.bedrooms <= 12) { out.f.bed = Math.round(j.bedrooms); hit('الغرف', out.f.bed); }
    if (num(j.bathrooms) != null && j.bathrooms >= 0 && j.bathrooms <= 12) { out.f.bath = Math.round(j.bathrooms); hit('الحمّامات', out.f.bath); }
    if (j.compound === true) { out.f.comp = 1; hit('داخل كمبوند', 'نعم'); }
    if (j.completion === 1 || j.completion === 2) { out.f.completion = j.completion; hit('حالة التسليم', E.COMPLETION[j.completion]); }
  } else {
    if (num(j.floor) != null && j.floor >= 0 && j.floor <= 60) { out.f.floor = Math.round(j.floor); hit('الدور', out.f.floor === 0 ? 'أرضي' : out.f.floor); }
    if (num(j.age) != null && j.age >= 0 && j.age <= 150) { out.f.age = j.age; hit('عمر العقار', j.age + ' سنة'); }
  }
  if (Number.isInteger(j.finish) && E.FINISH[j.finish]) { out.f.finish = j.finish; hit('التشطيب', E.FINISH[j.finish]); }
  if (num(j.price) > 0) { out.price = j.price; hit('السعر المعلن', n0(j.price) + ' جنيه'); }
  if (num(j.years) > 0 && j.years <= 30) { out.pay = { down: num(j.downPayment) != null && j.downPayment >= 0 && j.downPayment < 1 ? j.downPayment : null, years: j.years }; hit('نظام السداد', `تقسيط على ${j.years} سنوات${out.pay.down == null ? '' : ` بمقدم ${Math.round(out.pay.down * 100)}%`}`); }
  const cash = E.cashEq(out.price, out.pay); if (out.pay && out.price) hit('يساوي كاش اليوم', cash ? n0(cash) + ' جنيه' : 'لا يُحسب: المقدم غير مذكور');
  if (cash && out.units) hit('سعر المتر كاش', n0(cash / out.units) + ' جنيه/م²');
  return out;
}
function wireAd() {
  const box = $('#ad-box'); if (!box) return; const out = $('#ad-out', box), stt = $('#ad-status', box), ta = $('#ad-text', box);
  ta.addEventListener('input', () => { S.adText = ta.value; });
  const rules = () => { if (!ta.value.trim()) { stt.textContent = 'الصق نص الإعلان أولًا.'; ta.focus(); return; } S.parsed = E.parseListing(ta.value); S.parsedBy = 'قواعد نصية'; stt.textContent = ''; out.innerHTML = parsedHTML(); };
  box.addEventListener('click', async ev => {
    const id = ev.target.id;
    if (id === 'ad-rules') rules();
    else if (id === 'ad-sample') { ta.value = S.adText = SAMPLE_AD; rules(); }
    else if (id === 'ad-llm' && AI.sample) {
      if (!ta.value.trim()) { stt.textContent = 'الصق نص الإعلان أولًا.'; return; }
      stt.textContent = 'جارٍ القراءة…';
      try { const j = await askJson(`استخرج بيانات الإعلان العقاري التالي وأعد JSON فقط بالمفاتيح: type (واحدة من residential, commercial, industrial, hotel, land)، usageIndex (ترتيب الاستخدام داخل النوع: ${JSON.stringify(E.USAGE)})، districtId (إن كان النوع residential فواحد من: ${E.cities.map(c => c.id + '=' + c.ar).join('، ')}؛ وإلا فواحد من: ${E.districts.map(d => d.id + '=' + d.ar).join('، ')})، area (بالمتر المربع)، bedrooms، bathrooms، compound (true إن ذُكر أنه داخل كمبوند)، completion (1 جاهز، 2 تحت الإنشاء)، floor، finish (0 بدون، 1 نصف، 2 كامل، 3 فاخر)، age، price (بالجنيه رقمًا)، downPayment (كسر بين 0 و1)، years (سنوات التقسيط). استخدم null لكل ما لا يرد في النص، ولا تخمّن.\n\nالنص:\n"""${ta.value.slice(0, 2000)}"""`);
        S.parsed = fromLlm(j); S.parsedBy = 'نموذج لغوي (Claude)'; stt.textContent = ''; out.innerHTML = parsedHTML();
      } catch (e) { stt.textContent = 'تعذّرت القراءة بالنموذج اللغوي الآن. استخدم زر «اقرأ الإعلان».'; }
    } else if (id === 'ad-use' && S.parsed) {
      const p = S.parsed, d = E.D[p.districtId], f = Object.assign({}, DEF[p.type].f);
      for (const k in f) if (p.f[k] != null) f[k] = p.f[k];
      S.form = { type: p.type, gov: d.gov, districtId: d.id, pocketId: null, street: '', doc: {}, units: p.units, f };
      S.formErrors = null; S.parsed = null; S.adText = ''; S.dirty = true; render(); toast('مُلئت البيانات من الإعلان. راجعها ثم احسب التقدير.');
    }
  });
}

/* ==================== مصادر الأرقام ==================== */
/* ---- تبويب الأرقام المرجعية */
const RST = { approved: ['ok', 'معتمد'], review: ['warning', 'ينتظر الاعتماد'], missing: ['critical', 'ناقص'] };
const refPill = s => pill(RST[s][0], RST[s][1]);
const refDate = r => r.date ? (r.seen ? '<span class="muted small">اطُّلع عليه</span> ' : '') + fdate(r.date) : '—';
const n0s = x => x >= 1000 ? n0(x) : trim(x);
const refVal = r => r.kind === 'table' ? 'جدول حسب العمر' : r.value == null ? '—' : r.kind === 'pct' ? trim(r.value) + '%' : n0s(r.value);
const refSrc = r => r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.source)}</a>` : esc(r.source);
/* ==================== القرارات المعتمدة ==================== */
/* ==================== واجهات التكامل ==================== */
const API = [
  { m: 'GET', p: '/api/v1/health', d: 'حالة الخدمة وتاريخ لقطة البيانات' },
  { m: 'GET', p: '/api/v1/meta', d: 'أنواع العقارات (فعلي أو تجريبي) والمدن والمناطق وقوائم الاختيار' },
  { m: 'POST', p: '/api/v1/valuations', d: 'القيمة السوقية والمرجعية والإيجارية لعقار مع النطاق والموثوقية والعقارات المشابهة', b: { type: 'residential', districtId: 'rnc', pocketId: Z5, units: 150, f: { usage: 0, bed: 3, bath: 2, finish: 2, completion: 1, comp: 0 }, building: { yearBuilt: 2006, condition: 'average' } } },
  { m: 'GET', p: '/api/v1/price-map', q: { type: 'residential', kind: 'sale', gov: 'القاهرة' }, d: 'وسيط سعر الوحدة في المحافظات والمدن والأحياء والمناطق المتجانسة' },
  { m: 'GET', p: '/api/v1/price-points', q: { cityId: 'rcr' }, d: 'أسعار متر منشورة من مصادر أخرى، حسب المكان ونوع الوحدة' },
  { m: 'GET', p: '/api/v1/rents', d: 'الإيجارات الشهرية المنشورة والعقود المسجّلة' },
  { m: 'POST', p: '/api/v1/rent-estimates', d: 'الإيجار الشهري لوحدة بمواصفاتها، وأثر كل صفة', b: { cityId: 'roc', place: 'الحي المتميز', area: 120, floor: 4, elevator: 'no', furnished: '', finish: '' } },
  { m: 'GET', p: '/api/v1/building-materials', d: 'أسعار مواد البناء حسب الشهر ومصدرها' },
  { m: 'POST', p: '/api/v1/building-materials', d: 'استقبال نشرة مواد البناء الشهرية من الجهة', b: { entity: 'اسم الجهة', month: '2026-11', source: 'اسم النشرة', url: 'https://example.gov.eg', prices: { steel: 41340, cement: 216.71 } }, noTry: true },
  { m: 'GET', p: '/api/v1/quality', d: 'جودة التقدير بمقاييس COD وPRD وحدود معيار IAAO' },
  { m: 'GET', p: '/api/v1/requests', d: 'الطلبات وحالة كل طلب' },
  { m: 'GET', p: '/api/v1/market-anchors', d: 'مؤشرات أسعار منشورة ومتحقَّق منها للمقارنة' },
  { m: 'GET', p: '/api/v1/reference-tables', d: 'الأرقام المرجعية ومصادرها وحالة كل رقم' },
  { m: 'POST', p: '/api/v1/reference-tables/land', d: 'استقبال أسعار الأراضي من الجهة مباشرة، وتنتظر اعتماد اللجنة', b: { entity: 'اسم الجهة', rows: [{ governorate: 'القاهرة', city: 'القاهرة الجديدة', place: 'الحي الرابع', pricePerMeter: 25800, basis: 'طرح حكومي', date: '2026-06-22', source: 'كراسة شروط بيت الوطن، المرحلة 11', url: 'https://www.elbalad.news/7013264' }] }, noTry: true },
  { m: 'POST', p: '/api/v1/listings/parse', d: 'استخراج خصائص إعلان من نص عربي حر', b: { text: SAMPLE_AD } },
  { m: 'POST', p: '/api/v1/accuracy-tests', d: 'قياس الدقة على جدول عقارات معلومة القيمة (نص CSV أو منسوخ من Excel)', b: { table: 'نوع العقار,المدينة,الحي,المساحة,الغرف,القيمة,أساس القيمة\nشقة,القاهرة الجديدة,التجمع الخامس,150,3,8000000,سعر عرض' } },
  { m: 'GET', p: '/api/v1/decisions', d: 'قرارات اللجان' },
  { m: 'POST', p: '/api/v1/decisions', d: 'تسجيل قيمة معتمدة لعقار (للحفظ فقط، ولا تغيّر تقدير عقار آخر)', b: { property: { type: 'land', districtId: 'roc', units: 2000, f: { usage: 1 } }, approved: 7400000, reason: 'معاينة ميدانية', by: 'لجنة التقييم' }, noTry: true },
  { m: 'GET', p: '/api/v1/objections', d: 'الاعتراضات على القيم المعتمدة وحالة كل اعتراض وميعاده' },
  { m: 'POST', p: '/api/v1/objections', d: 'تسجيل اعتراض على قرار', b: { decisionId: 'D1', reason: 'error', details: 'المساحة في العقد 140 م²', notifiedAt: '2026-12-01', receivedAt: '2026-12-10', by: 'اسم الموظف' }, noTry: true },
  { m: 'POST', p: '/api/v1/objections/resolve', d: 'تسجيل القرار النهائي في اعتراض', b: { decisionId: 'D1', outcome: 'amended', value: 7200000, reason: 'ثبت خطأ المساحة', by: 'رئيس لجنة المراجعة' }, noTry: true },
  { m: 'GET', p: '/api/v1/audit-log', d: 'سجل التدقيق' }
];
function vApi(root) {
  const A = S.api, ep = API[A.i], qs = ep.q ? '?' + Object.keys(ep.q).map(k => k + '=' + ep.q[k]).join('&') : '';
  const curl = `curl ${ep.m === 'POST' ? '-X POST ' : ''}"http://localhost:4173${ep.p}${qs}"` + (ep.b ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(ep.b)}'` : '');
  const MAIN = ['POST valuations', 'GET price-map', 'POST rent-estimates', 'POST decisions', 'POST objections', 'POST reference-tables/land'].map(k => API.findIndex(e => `${e.m} ${e.p.replace('/api/v1/', '')}` === k)).filter(i => i >= 0);
  const list = L => `<div class="scroll"><table class="tbl"><tbody>${L.map(i => { const e = API[i]; return `<tr class="click${i === A.i ? ' sel' : ''}" data-i="${i}" tabindex="0"><td><span class="verb ${e.m.toLowerCase()}">${e.m}</span></td><td><code class="path">${e.p}</code></td><td class="muted">${e.d}</td></tr>`; }).join('')}</tbody></table></div>`;
  root.innerHTML = `
  <div class="grid2">
    <div class="panel" id="api-list"><div class="phead"><h2>أهم المسارات</h2><span class="sub">اختر مسارًا لعرض مثاله. الصيغة JSON.</span></div>${list(MAIN)}
      <details class="more" id="api-all"${MAIN.includes(A.i) ? '' : ' open'}><summary><b>باقي المسارات (${API.length - MAIN.length})</b></summary><div class="morein">${list(API.map((e, i) => i).filter(i => !MAIN.includes(i)))}</div></details>
      <details class="more" id="api-run"><summary><b>التشغيل والحماية</b></summary><div class="morein small">تعمل المسارات على <code class="path">http://localhost:4173</code> بعد تشغيل الخادم (<code class="path">npm start</code>)، ويمكن حمايتها بمفتاح في الترويسة <code class="path">X-API-Key</code>. زر «جرّب» يحسب الرد داخل الصفحة، كما يعيده الخادم.</div></details></div>
    <div class="panel"><div class="phead"><h2><span class="verb ${ep.m.toLowerCase()}">${ep.m}</span> <code class="path">${ep.p}${qs}</code></h2><span class="sub">${ep.d}</span><div class="end"><button class="btn sm primary" type="button" id="api-try"${ep.noTry ? ' disabled' : ''}>جرّب</button></div></div>
      <pre class="code">${esc(curl)}</pre>
      ${ep.noTry ? `<p class="note">${/land|materials/.test(ep.p) ? 'هذا المسار يضيف أرقامًا، فلا يُجرَّب من هنا.' : 'تسجيل القرارات يُجرَّب من خطوة «قرار اللجنة» في شاشة «تقييم عقار» حتى لا تُضاف قرارات وهمية إلى السجل.'}</p>` : ''}
      <div id="api-out" style="margin-top:12px">${A.out ? `<p class="small muted">الرد (HTTP ${A.out.status})${A.out.cut ? ' — معروض أول 6,000 حرف' : ''}</p><pre class="code">${esc(A.out.text)}</pre>` : ''}</div></div>
  </div>`;
  const pick = ev => { const tr = ev.target.closest('tr[data-i]'); if (tr && (ev.type === 'click' || ev.key === 'Enter')) { A.i = +tr.dataset.i; A.out = null; vApi(root); } };
  $('#api-list', root).addEventListener('click', pick); $('#api-list', root).addEventListener('keydown', pick);
  $('#api-try', root).addEventListener('click', () => { const r = E.handle(ep.m, ep.p, ep.q, ep.b), full = JSON.stringify(r.json, null, 2); A.out = { status: r.status, text: full.slice(0, 6000), cut: full.length > 6000 }; vApi(root); });
}

/* ==================== الرئيسية: من أين تبدأ، وماذا في كل شاشة ==================== */
/* ما ينتظر كل صفة الآن. القائمة والرئيسية والعدد في القائمة الجانبية من هنا */
const WAIT = { appraiser: x => x.status === 'draft' || x.status === 'back' || x.status === 'objection' && !x.d.objection.re, committee: x => x.status === 'sent' || x.status === 'objection', admin: () => false };
const waiting = () => E.workList(S.role === 'committee').filter(WAIT[S.role]);
const reqHref = x => '#decisions/' + (x.decisionId || x.id);
function todoHTML() {
  const L = waiting(), com = S.role === 'committee', nRev = E.refRows().filter(r => r.status === 'review').length, nMiss = E.refRows().filter(r => r.status === 'missing' && !r.optional).length;
  if (S.role === 'admin') return `<div class="panel" id="home-todo"><div class="phead"><h2>${nMiss ? `أرقام ناقصة: ${n0(nMiss)}` : 'لا توجد أرقام ناقصة'}</h2><span class="sub">بدونها لا تظهر القيمة المرجعية للعقار.</span></div><div class="actions"><a class="btn primary" href="#sources">${nMiss ? 'أضف الأرقام الناقصة' : 'افتح الأرقام'}</a></div></div>`;
  if (!L.length && !com) return '';
  return `<div class="panel" id="home-todo"><div class="phead"><h2>${com ? (L.length ? `طلبات تنتظر قرارك (${L.length})` : 'لا توجد طلبات تنتظر قرارك') : `طلبات تنتظرك (${L.length})`}</h2></div>
    ${L.length ? `<ul class="hlinks">${L.slice(0, 3).map(x => `<li><a href="${reqHref(x)}"><span><b>${E.reqName(x.id)}: ${esc(x.summary)}</b><small>${x.statusAr} · التقدير ${short(x.estimate)}${x.missing.length ? ' · ناقص مستندات' : ''}</small></span></a></li>`).join('')}</ul>${L.length > 3 ? '<div class="actions" style="margin-top:10px"><a class="btn" href="#decisions">كل الطلبات</a></div>' : ''}` : '<p class="muted">يظهر هنا كل طلب يرسله المقيّم.</p>'}
    ${com && nRev ? `<p class="note"><a href="#sources">أرقام مرجعية تنتظر اعتماد اللجنة: ${n0(nRev)}</a></p>` : ''}</div>`;
}
function vHome(root) {
  const v = S.result, open = v && v.ok && !S.dirty && !S.decision, ap = S.role === 'appraiser';
  const row = k => { const p = PAGES[k]; return `<li><a href="#${k}">${navIcon(p.icon)}<span><b>${P_AR(k, 'title')}</b><small>${P_AR(k, 'nav')}</small></span></a></li>`; };
  root.innerHTML = `${todoHTML()}
  ${!ap ? '' : `<div class="panel" id="home-start"><div class="phead"><h2>قيّم عقارًا في أربع خطوات</h2></div>
    <ol class="hsteps">${STEPS.map((s, i) => `<li><span class="num">${i + 1}</span><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol>
    <div class="actions" style="margin-top:16px">${open ? `<button type="button" class="btn primary" id="home-go" data-n="${reach()}">أكمل التقييم المفتوح</button><button type="button" class="btn" id="home-new">ابدأ تقييمًا جديدًا</button><span class="small muted">${subjectLine(v)}</span>` : '<button type="button" class="btn primary" id="home-new">ابدأ تقييم عقار</button>'}</div></div>`}
  <div class="panel" id="home-pages"><div class="phead"><h2>${ap ? 'باقي الصفحات' : 'صفحاتك'}</h2></div><ul class="hlinks two">${ROLES[S.role].pages.filter(k => k !== 'valuation').map(row).join('')}</ul></div>
  <div class="panel" id="home-data"><div class="phead"><h2>قبل أن تعتمد على الأرقام</h2></div>
    <ul class="plainlist dots"><li><b>السكني:</b> ${n0(RS.clean)} إعلان بيع فعلي، آخر رصد ${fdate(RS.dateMax)}. أسعار عرض، لا أسعار بيع تمت.</li>
      <li><b>الأراضي:</b> ${n0(E.stats.byType.land.sale)} سعرًا رسميًا منشورًا في 2026. ليست عقود بيع بين أفراد.</li>
      <li><b>التجاري والصناعي والفندقي:</b> أرقام تجريبية، ليست أسعار سوق.</li></ul></div>
  <details class="panel fold" id="home-ai"><summary><h2>أين يعمل الذكاء الاصطناعي، وأين يقرر الإنسان؟</h2></summary><p class="small muted" style="margin-bottom:10px">نموذج تعلّم آلي تدرّب على ${n0(RS.clean)} إعلان بيع سكني.</p>
    <div class="grid2 even"><section><h3 class="h3">النموذج يقترح</h3><ul class="plainlist dots"><li><b>يتوقع السعر:</b> رقم لعقارك يدخل في القيمة السوقية.</li><li><b>يعدّل الفروق:</b> يحسب أثر فرق المساحة والمكان والتشطيب بين عقارك والعقارات المشابهة.</li><li><b>يحدد النطاق:</b> أقل وأعلى قيمة مرجّحة، من أخطائه في الاختبار.</li></ul></section>
      <section><h3 class="h3">الإنسان يقرر</h3><ul class="plainlist dots"><li><b>المقيّم</b> يدخل بيانات العقار ويراجع الإعلانات ويرسل الطلب.</li><li><b>اللجنة</b> تعتمد القيمة، أو تعدّلها بسبب مكتوب، أو تعيد الطلب للمقيّم.</li><li><b>قرار اللجنة</b> يخص هذا العقار وحده، ولا يغيّر تقدير غيره.</li></ul></section></div></details>`;
  root.addEventListener('click', ev => { if (ev.target.id === 'home-go') go(+ev.target.dataset.n); else if (ev.target.id === 'home-new') { newValuation(); go(1); } });
}

/* ---------- الشاشات: الاسم والوصف مكتوبان هنا مرة واحدة، وتأخذهما القائمة والرئيسية ورأس الشاشة ---------- */
/* كل شاشة كبيرة في ملف مستقل، وتأخذ ما تحتاجه من هنا */
const CTX = { E, S, RS, DS, USER, IVS_URL, ptSrc, $, $$, esc, n0, n0s, sig3, trim, short, money, pct, fdate, ftime, fmonth, ICON, pill, seg, evTag, EV, EV_KEY, TYPE_OPTS, KIND_OPTS, srcLink, refPill, refDate, refVal, refSrc, refOf, compute, inputOf, AI, askJson, aiHints, PREV, ADS_LS, uploaded: up, go, saveLocal, toast, showTip, hideTip, render, newValuation, FORM0, DEF, rentName, vsEst, WAIT, reqHref, vCase, vReport };
const vSources = window.MuqayyimPages.sources(CTX), vMap = window.MuqayyimPages.map(CTX), vDecisions = window.MuqayyimPages.decisions(CTX);
const PAGES = {
  home: { title: 'الرئيسية', nav: 'من أين تبدأ', desc: 'التقدير استرشادي، والقيمة النهائية تعتمدها اللجنة.', icon: 'M4 11 12 4l8 7M6 10v10h12V10', fn: vHome },
  valuation: { title: 'تقييم عقار', nav: 'أدخل عقارًا واعرف قيمته', desc: 'أربع خطوات بالترتيب. كل خطوة تُفتح بعد إكمال التي قبلها.', icon: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6', fn: vValuation },
  decisions: { title: 'متابعة الطلبات', nav: 'أين وصل كل عقار قيّمته', desc: 'كل عقار قيّمته وحفظته: أين وصل، وما الخطوة التالية.',
    committee: { title: 'طلبات اللجنة', nav: 'طلبات المقيّمين والاعتراضات', desc: 'راجع كل طلب أرسله المقيّم، ثم اعتمده أو عدّله أو أعده إليه.' },
    admin: { title: 'الطلبات وسجل النظام', nav: 'كل الطلبات، ومن فعل ماذا', desc: 'للاطلاع: كل الطلبات، وسجل كل ما حدث في النظام.' }, what: 'كل عقار حفظته: ما ينقصه، وقرار اللجنة فيه، وملفه للطباعة.', when: 'تبدأ يومك، أو تريد إكمال طلب محفوظ، أو وصلك اعتراض.', icon: 'M7 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 12l2 2 4-4', fn: vDecisions },
  'price-map': { title: 'خريطة الأسعار', nav: 'الأسعار بالمحافظة والمدينة والحي', desc: 'اختر المحافظة، ثم المدينة، ثم الحي، لترى سعر المتر.', icon: 'M9 4 3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7zM9 4v13M15 7v13', fn: vMap },
  sources: { title: 'إدخال الأرقام واعتمادها', nav: 'سعر الأرض وتكلفة البناء وغيرها', desc: 'مسؤول النظام يضيف كل رقم من مصدره، وعضو من اللجنة يعتمده. المقيّم لا يحتاج هذه الصفحة عادةً.', icon: 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3', fn: vSources },
  accuracy: { title: 'دقة التقدير', nav: 'هل أعتمد على الرقم؟', desc: 'جرّبنا النظام على عقارات نعرف سعرها المعلن. هنا النتيجة.', icon: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 12v.1', fn: vAccuracy },
  api: { title: 'الربط مع الأنظمة', nav: 'للفريق التقني فقط', desc: 'للفريق التقني: ربط مُقيِّم بأنظمة الجهة الأخرى.', icon: 'm8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', fn: vApi }
};
const P_AR = (k, f) => (PAGES[k][S.role] || PAGES[k])[f] || PAGES[k][f];   // الشاشة نفسها قد يختلف اسمها حسب الصفة
const navIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const navHTML = () => { const n = waiting().length; return ['home'].concat(ROLES[S.role].pages).map(k => `<a href="#${k}">${navIcon(PAGES[k].icon)}<span><b>${P_AR(k, 'title')}</b><small>${P_AR(k, 'nav')}</small></span>${k === 'decisions' && n ? `<em class="nbadge" aria-label="${n} تنتظرك">${n}</em>` : ''}</a>`).join(''); };
/* التبديل بين الصفات. stay: يبقى في الشاشة نفسها بصفة من يملكها */
function setRole(x, stay) { S.role = x; S.dby = ''; try { localStorage.setItem(ROLE_LS, x); } catch (e) { /* لا شيء */ } $('#role').value = x; if (stay || location.hash === '#home' || !location.hash) render(); else location.hash = 'home'; }
function vWrongRole(root, key) {
  const to = OWNED[key][0];
  root.innerHTML = `<div class="empty" id="wrong-role"><h2>هذه الشاشة لـ${ROLES[to].ar.replace(/^ال/, 'ل')}</h2><p>أنت تعمل الآن بصفة «${ROLES[S.role].ar}».</p><div class="actions" style="margin-top:14px">${ROLE_BTN(to, `انتقل إلى صفة «${ROLES[to].ar}»`, ' primary')}<a class="btn" href="#home">الرئيسية</a></div></div>`;
}
const OLD = { overview: 'sources', 'market-data': 'sources', reference: 'sources/refs', alerts: 'home' };   // روابط النسخ السابقة
const SEG = {
  mtype: v => { S.map.type = v; }, mkind: v => { S.map.kind = v; }, mcls: v => { S.map.cls = v; }
};
let current = null, navNow = '';
function render() {
  let h = (location.hash || '').slice(1).split('/'); if (OLD[h[0]]) { history.replaceState(null, '', '#' + OLD[h[0]]); h = OLD[h[0]].split('/'); }
  const key = PAGES[h[0]] ? h[0] : 'home', at = key + '/' + (h[1] || '') + (h[2] ? '/' + h[2] : ''), P = PAGES[key];
  const old = $('#view'), root = old.cloneNode(false); old.replaceWith(root);   // عنصر جديد حتى لا تتراكم معالجات الأحداث
  const wrong = OWNED[key] && !OWNED[key].includes(S.role); useSlot(key === 'decisions' && h[1] && (h[1][0] === 'T' || h[2] === 'report') ? 'case' : 'val');
  const nh = navHTML(); if (nh !== navNow) $('#nav').innerHTML = navNow = nh; $('#page-title').textContent = P_AR(key, 'title'); $('#page-desc').textContent = P_AR(key, 'desc');
  $$('#nav a').forEach(a => { if (a.getAttribute('href') === '#' + key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  root.addEventListener('click', ev => { const b = ev.target.closest('[data-seg] button'); if (!b) return; const name = b.parentNode.dataset.seg; if (SEG[name]) { SEG[name](b.dataset.v); render(); } });
  if (at !== 'sources/refs') S.refOpen = null;
  hideTip(); if (wrong) vWrongRole(root, key); else P.fn(root, h[1], h[2]);
  if (current !== at) { $('#main').scrollTop = 0; if (current && innerWidth <= 760) scrollTo(0, 0); current = at; }
}
// المطوي لا يُطبع، فتُفتح أقسام التقرير وملف الأدلة قبل الطباعة ثم ترجع كما كانت
let shut = []; addEventListener('beforeprint', () => { shut = $$('.report details:not([open])'); shut.forEach(x => { x.open = true; }); }); addEventListener('afterprint', () => { shut.forEach(x => { x.open = false; }); shut = []; });
$('#snap').textContent = fdate(RS.dateMax);
$('#role').innerHTML = Object.keys(ROLES).map(k => `<option value="${k}"${k === S.role ? ' selected' : ''}>${ROLES[k].ar}</option>`).join('');
$('#role').addEventListener('change', ev => setRole(ev.target.value));
$('#main').addEventListener('click', ev => { const b = ev.target.closest('[data-role]'); if (b) setRole(b.dataset.role, true); });
const rail = $('.rail'), mb = $('#menu-btn'), menu = on => { rail.classList.toggle('open', on); mb.setAttribute('aria-expanded', on); };
mb.addEventListener('click', () => menu(!rail.classList.contains('open')));
$('#nav').addEventListener('click', () => menu(false));
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') menu(false); });
window.addEventListener('hashchange', render);
render();
})();
