/* تقييم الأراضي من أسعار رسمية منشورة (land-data.js). لا سجلات تجريبية هنا ولا نسب من عندنا.
   ثلاث حالات حسب الاستخدام:
   - صناعي: سعر المتر المحدد في قرار مجلس الوزراء، والإيجار هو مقابل الانتفاع السنوي في القرار نفسه.
   - قطعة سكنية صغيرة: السعر المنشور للمدينة في طرح رسمي.
   - باقي الاستخدامات: متوسط رقمين، توقّع نموذج ووسيط قطع مشابهة، كما في السكني. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f; else r.MuqayyimLandModel = f; })(typeof self !== 'undefined' ? self : this, function createLand(DATA, H) {
'use strict';
const { median, quantile, solve, clamp, letterOf, GRADE, MODEL_AR } = H;
const USES = ['سكني: قطعة صغيرة', 'تجاري أو إداري', 'صناعي (مصنع)', 'مخازن أو لوجستي', 'خدمات (مدرسة، حضانة، طبي، نادٍ)', 'مشروع عمراني متكامل', 'سكني: بلوك عمارات'];
const SHORT = ['سكنية صغيرة', 'تجارية أو إدارية', 'صناعية', 'مخازن', 'خدمات', 'لمشروع عمراني', 'لبلوك سكني'];
const U = { res: 0, com: 1, ind: 2, wh: 3, srv: 4, mix: 5, block: 6 }, MODELED = [1, 3, 4, 5, 6];
const CITY = {}, SRC = {}; DATA.offers.forEach(o => SRC[o.id] = o);
const cities = DATA.cities.map(c => CITY[c.id] = Object.assign({ n: 0, land: true }, c));
const n0 = v => Math.round(v).toLocaleString('en-US');
const plots = DATA.plots.map((p, i) => { const src = p.o.map(id => SRC[id]).sort((a, b) => b.date < a.date ? -1 : 1)[0]; return { id: 'L' + (i + 1), districtId: p.c, use: p.u === 0 && !p.k ? U.block : p.u, units: p.a, ppu: p.p, t: p.t, adm: p.u === 1 && /^(نشاط )?[إا]داري/.test(p.t) ? 1 : 0, src, date: src.date, times: p.o.length }; });
const IND = {}; DATA.industrial.rows.forEach(r => IND[r[0]] = { id: r[0], ppu: r[1], year: r[2], via: DATA.industrial.src[r[3]] });
plots.forEach(p => CITY[p.districtId].n++); cities.forEach(c => { if (IND[c.id]) c.n++; });
const rows = plots.filter(p => MODELED.includes(p.use)), MIN_CITY = 2, K_COMP = 5, REF_AREA = 2000;

/* النموذج: لوغاريتم سعر المتر = الاستخدام + المدينة + أثر المساحة (للتجاري والخدمات) + نشاط إداري فقط */
const ids = cities.map(c => c.id), BASE = 8, N = BASE + ids.length * 2;
const vec = p => { const L = [[0, 1]]; const k = [U.wh, U.srv, U.mix, U.block].indexOf(p.use); if (k >= 0) L.push([1 + k, 1]); const la = p.units ? Math.log(p.units / REF_AREA) : 0; if (p.use === U.com) { L.push([5, la]); if (p.adm) L.push([7, 1]); } if (p.use === U.srv) L.push([6, la]); const c = ids.indexOf(p.districtId); L.push([BASE + c, 1]); if (p.use === U.com) L.push([BASE + ids.length + c, 1]); return L; };
function fit(R) {
  const A = Array.from({ length: N }, () => new Array(N).fill(0)), b = new Array(N).fill(0);
  for (const r of R) { const v = vec(r), y = Math.log(r.ppu); for (const [i, x] of v) { b[i] += x * y; for (const [j, z] of v) A[i][j] += x * z; } }
  for (let i = 0; i < N; i++) A[i][i] += i === 0 ? 1e-6 : i < BASE ? .3 : i < BASE + ids.length ? .5 : 1;
  return solve(A, b);
}
const predict = (w, p) => vec(p).reduce((s, [i, x]) => s + w[i] * x, 0);
function core(s, R, w) {
  const city = R.filter(r => r.districtId === s.districtId), same = city.filter(r => r.use === s.use), h = predict(w, s);
  if (city.length < MIN_CITY) return { ok: false, nCity: city.length };
  const gap = r => s.units && r.units ? Math.abs(Math.log(s.units / r.units)) : 1;
  const near = (L, far) => L.map(r => ({ r, far, adj: Math.log(r.ppu) + h - predict(w, r), gap: gap(r) + (far ? Math.abs(h - predict(w, r)) : 0) + (r.adm !== s.adm ? .2 : 0) })).sort((a, b) => a.gap - b.gap);
  let comps = near(same, false).slice(0, K_COMP); if (!comps.length) comps = near(R.filter(r => r.use === s.use && r.districtId !== s.districtId), true).slice(0, K_COMP);
  const comp = median(comps.map(c => c.adj));
  return { ok: true, tier: same.length >= 3 ? 1 : same.length ? 2 : 3, nSame: same.length, nCity: city.length, comps, h, comp, y: (h + comp) / 2 };
}
const W = fit(rows);
/* قياس الفرق: نخفي كل قطعة (ومعها أي قطعة بنفس المدينة والاستخدام والسعر، لأنها غالبًا من المشروع نفسه) ونتوقع سعرها من الباقي */
let ev = null;
function evaluate() {
  if (ev) return ev;
  const e = [], T = { 1: [], 2: [], 3: [] }, byU = {}; let refused = 0;
  for (const p of rows) { const R = rows.filter(q => !(q.districtId === p.districtId && q.use === p.use && q.ppu === p.ppu)), c = core(p, R, fit(R)); if (!c.ok) { refused++; continue; } const le = c.y - Math.log(p.ppu), ae = Math.abs(Math.exp(le) - 1); e.push(ae); T[c.tier].push([ae, Math.abs(le)]); (byU[p.use] = byU[p.use] || []).push(ae); }
  const sm = a => ({ n: a.length, mdape: median(a), within10: a.filter(x => x <= .1).length / a.length, within20: a.filter(x => x <= .2).length / a.length });
  return (ev = Object.assign(sm(e), { refused, q80: [1, 2, 3].reduce((o, t) => (o[t] = quantile(T[t].map(x => x[1]), .8), o), {}), byTier: [1, 2, 3].map(t => Object.assign({ tier: t }, sm(T[t].map(x => x[0])))), byUse: Object.keys(byU).map(u => Object.assign({ use: +u, ar: USES[u] }, sm(byU[u]))) }));
}
const usu = DATA.usufruct.filter(u => !(u.c === 'rnc' && u.a === 4200)).map(u => ({ id: u.c, ar: CITY[u.c].ar, units: u.a, year: u.y, ppuYear: u.y / u.a, t: /ملاعب/.test(u.t) ? 'ملاعب' : /ناد/.test(u.t) ? 'نادٍ اجتماعي' : /سوق/.test(u.t) ? 'سوق تجاري' : u.t, src: SRC[u.o] }));   // أرض القاهرة الجديدة (4,200 م²) مستبعدة: مصدر كتب 4.2 مليون وآخر 42 مليون
function inputError(inp) {
  const u = +inp.units, f = inp.f || {}, use = Math.round(+f.usage || 0);
  if (!CITY[inp.districtId]) return 'المدينة غير معروفة لنوع الأراضي. اختر مدينة من القائمة (راجع landCities في GET /api/v1/meta).';
  if (!(u >= 50 && u <= 500000)) return 'المساحة يجب أن تكون بين 50 و500,000.';
  if (!(use >= 0 && use < USES.length)) return 'الاستخدام غير معروف.'; return '';
}
const compOut = (r, adj, sim) => ({ id: r.id, source: r.src.via, url: r.src.url, offer: r.src.ar, districtId: r.districtId, district: CITY[r.districtId].ar, sector: '', units: r.units, desc: r.t, date: r.date, km: null, ask: r.units ? r.ppu * r.units : null, pay: null, ppu: r.ppu, adjPpu: Math.round(adj), sim });
const srcOf = L => { const m = {}; L.forEach(r => { const a = m[r.src.id] = m[r.src.id] || { name: r.src.ar, via: r.src.via, url: r.src.url, count: 0, latest: r.date }; a.count++; }); return Object.values(m).sort((a, b) => a.latest < b.latest ? 1 : -1); };
function valuate(input, o) {
  o = o || {}; input = input || {}; const bad = inputError(input); if (bad) return { ok: false, code: 'invalid', errors: [bad] };
  const units = +input.units, f0 = input.f || {}, use = Math.round(+f0.usage || 0), city = CITY[input.districtId], f = { usage: use, adm: use === U.com && +f0.adm ? 1 : 0 }, s = { type: 'land', districtId: city.id, pocketId: null, street: String(input.street || '').slice(0, 120), units, f };
  const sub = { districtId: city.id, use, units, adm: f.adm }, refuse = (reasons, suggestions) => ({ ok: false, code: 'insufficient', type: 'land', typeAr: 'أراضٍ', district: city.ar, units, reasons, suggestions });
  const out = x => Object.assign({ ok: true, type: 'land', typeAr: 'أراضٍ', unit: 'م²', units, evidence: 'official', basis: 'أسعار طرح رسمية', district: { id: city.id, ar: city.ar, gov: city.gov }, sector: null, street: s.street, summary: `أرض ${f.adm ? 'إدارية' : SHORT[use]} — ${n0(units)} م² — ${city.ar}`, subject: s, widened: false, use, rentComparables: [], anchors: null, fieldVisit: false }, x);
  const conf = (score, reasons) => { score = clamp(Math.round(score), 5, 95); const l = letterOf(score); return { score, letter: l, grade: GRADE[l][0], gradeAr: GRADE[l][1], reasons }; };
  const noRent = { ok: false, reason: 'غير متاحة: لا يوجد سعر إيجار رسمي منشور لهذا الاستخدام.', examples: [], published: usu };
  const flat = (ppu, lo, hi, m) => ({ value: ppu * units, low: lo * units, high: hi * units, ppu, spread: 0, fixed: lo === hi, methods: [Object.assign({ ppu, value: ppu * units, weight: 1 }, m)] });

  if (use === U.ind) {
    const d = DATA.industrial, r = IND[city.id], list = Object.keys(IND).map(id => CITY[id].ar).join('، ');
    if (!r) return refuse([`سعر الأرض الصناعية في ${city.ar} غير مسجّل عندنا. المسجّل من قرار مجلس الوزراء 66 لسنة 2026: ${list}.`], ['أضف سعر المدينة من نص القرار في الجريدة الرسمية (العدد 33 مكرر، 18 أغسطس 2026).', 'أو اختر «مخازن أو لوجستي» لو هذا هو الاستخدام الفعلي.']);
    const src = { id: 'ind', ar: d.ar, via: r.via.via, url: r.via.url }, all = Object.values(IND).map(x => ({ id: 'D-' + x.id, districtId: x.id, units: null, ppu: x.ppu, t: 'أرض صناعية، سعر التمليك في القرار', date: d.date, src: { id: 'ind', ar: d.ar, via: x.via.via, url: x.via.url } })).sort((a, b) => (b.districtId === city.id) - (a.districtId === city.id));
    const year = r.year * units, wh = plots.filter(p => p.use === U.wh && p.districtId === city.id).map(p => p.ppu);
    return out({ asOf: d.date, mode: 'decree', market: flat(r.ppu, r.ppu, r.ppu, { key: 'decree', ar: 'سعر المتر في قرار مجلس الوزراء 66 لسنة 2026', note: 'سعر محدد، لا يتغيّر بالمساحة' }),
      rent: { ok: true, monthly: year / 12, annual: year, low: null, high: null, ppuMonthly: r.year / 12, ppuYear: r.year, official: true, method: `القرار نفسه يحدد ${n0(r.year)} جنيهًا للمتر في السنة لحق الانتفاع أو الإيجار (نحو ${d.rentPct}% من سعر التمليك)، ويزيد 10% كل سنة.`, sources: [{ name: d.ar + '، نقلًا عن ' + r.via.via, url: r.via.url, date: d.date }] },
      confidence: conf(60, [{ ok: false, text: 'سعر تخصيص من الدولة للمصانع، وليس سعر سوق.' + (wh.length ? ` للمقارنة: أرض مخازن في ${city.ar} معلنة بنحو ${n0(median(wh))} جنيه للمتر.` : '') }, { ok: true, text: 'السعر محدد بقرار رسمي، ويسري على العقود من 1 يوليو 2026 إلى 30 يونيو 2027.' }]),
      factors: [], comparables: all.map(x => compOut(x, x.ppu, null)), sources: srcOf([Object.assign({}, all[0], { src })]), assumptions: [{ label: 'القيمة', value: 'سعر المتر في القرار × المساحة' }, { label: 'الإيجار', value: 'مقابل الانتفاع السنوي في القرار × المساحة ÷ 12' }] });
  }
  if (use === U.res) {
    const L = plots.filter(p => p.use === U.res && p.districtId === city.id), have = cities.filter(c => plots.some(p => p.use === U.res && p.districtId === c.id)).map(c => c.ar).join('، ');
    if (!L.length) return refuse([`لا يوجد عندنا سعر رسمي منشور لقطعة سكنية صغيرة في ${city.ar}.`, `المدن المتاحة: ${have}.`], ['أضف سعرًا من طرح أو مزاد رسمي في المدينة.', 'أو اختر «سكني: بلوك عمارات» لو القطعة كبيرة لعمارات.']);
    const v = L.map(p => p.ppu), ppu = median(v), same = L.length === 1, prog = /بيت الوطن/.test(L[0].t) ? 'بيت الوطن (للمصريين بالخارج، يُسدد بالدولار)' : '«مسكن»';
    return out({ asOf: L.map(p => p.date).sort().pop(), mode: 'published', market: flat(ppu, Math.min(...v), Math.max(...v), { key: 'published', ar: same ? 'السعر الرسمي المنشور للمدينة' : `وسيط ${L.length} أسعار رسمية منشورة للمدينة`, note: 'برنامج ' + prog }), rent: noRent,
      confidence: conf(same ? 50 : 56, [{ ok: false, text: same ? 'سعر رسمي واحد منشور للمدينة، فلا يظهر الفرق بين أحيائها.' : `${L.length} أسعار رسمية فقط منشورة للمدينة.` }, { ok: false, text: `سعر برنامج ${prog}، وقد يختلف عن البيع بين الأفراد.` }, { ok: true, text: 'السعر من طرح حكومي معلن في 2026.' }]),
      factors: [], comparables: L.map(p => compOut(p, p.ppu, null)), sources: srcOf(L), assumptions: [{ label: 'القيمة', value: 'السعر المنشور × المساحة، بلا أي تعديل' }] });
  }
  const c = core(sub, rows, W);
  if (!c.ok) return refuse([`القطع المعلنة رسميًا في ${city.ar}: ${c.nCity}، والحد الأدنى ${MIN_CITY}.`], ['أضف أسعار طرح أو مزاد رسمي في المدينة.', 'إحالة الحالة إلى اللجنة لتقدير يدوي.']);
  const ppu = Math.exp(c.y), E = evaluate(), half = Math.max(E.q80[c.tier], Math.abs(c.h - c.comp) / 2), dis = Math.exp(Math.abs(c.h - c.comp)) - 1, err = Math.round(E.byTier[c.tier - 1].mdape * 100);
  const reasons = [], nm = `قطع ${SHORT[use]} في ${city.ar}`; let score = 76;
  if (c.tier === 1) reasons.push({ ok: true, text: `${c.nSame} ${nm} بأسعار رسمية معلنة.` }); else if (c.tier === 2) { score -= 14; reasons.push({ ok: false, text: `${c.nSame === 1 ? 'قطعة واحدة فقط' : 'قطعتان فقط'} من الاستخدام نفسه في ${city.ar}.` }); } else { score -= 30; reasons.push({ ok: false, text: `لا توجد ${nm}، فاستُخدمت قطع من الاستخدام نفسه في مدن أخرى بعد تعديل فرق المدينة.` }); }
  reasons.push({ ok: false, text: 'الأسعار من طرح حكومي معلن، وليست عقود بيع بين أفراد.' });
  if (dis > .25) { score -= 8; reasons.push({ ok: false, text: `توقّع النموذج بعيد عن القطع المشابهة (${Math.round(dis * 100)}% بينهما).` }); } else reasons.push({ ok: true, text: 'توقّع النموذج قريب من القطع المشابهة.' });
  const us = rows.filter(r => r.use === use).map(r => r.units); if (units < Math.min(...us) || units > Math.max(...us)) { score -= 12; reasons.push({ ok: false, text: 'المساحة خارج مساحات القطع المعلنة لهذا الاستخدام.' }); }
  reasons.push({ ok: err <= 20, text: `جرّبنا الطريقة على قطع معلومة السعر في الحالة نفسها: نصفها فرقه ${err}% أو أقل.` });
  const mean = fn => rows.reduce((a, r) => a + fn(r), 0) / rows.length, part = (r, t) => vec(r).filter(([i]) => t(i)).reduce((a, [i, x]) => a + W[i] * x, 0), isCity = i => i >= BASE, isUse = i => i > 0 && i < 5 || i === 7, isArea = i => i === 5 || i === 6, sv = Object.assign({}, sub);
  const hasArea = use === U.com || use === U.srv, factors = [[`${city.ar} مقارنةً بمتوسط المدن الجديدة في الطرح`, isCity], [`الاستخدام: ${f.adm ? 'إداري فقط' : USES[use]}`, isUse], [`المساحة: ${n0(units)} م²`, isArea]].filter(x => hasArea || x[1] !== isArea).map(([label, t]) => ({ label, pct: Math.exp(part(sv, t) - mean(r => part(r, t))) - 1 })).filter(x => Math.abs(x.pct) >= .005).sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
  const m = (key, ar, y, note, extra) => Object.assign({ key, ar, ppu: Math.exp(y), value: Math.exp(y) * units, weight: .5, note }, extra);
  return out({ asOf: rows.map(r => r.date).sort().pop(), mode: 'model', tier: c.tier, widened: c.tier === 3, tierAr: c.tier < 3 ? `قطع من الاستخدام نفسه في ${city.ar}` : 'قطع من الاستخدام نفسه في مدن أخرى',
    market: { value: ppu * units, low: ppu * units * Math.exp(-half), high: ppu * units * Math.exp(half), ppu, spread: half, methods: [m('hedonic', MODEL_AR, c.h, `تعلّم من ${rows.length} قطعة`, { trained: rows.length }), m('comps', 'القطع المشابهة', c.comp, `وسيط ${c.comps.length} بعد تعديل الفروق`)] },
    rent: noRent, confidence: conf(score, reasons), fieldVisit: letterOf(score) === 'D', factors, comparables: c.comps.map(x => compOut(x.r, Math.exp(x.adj), null)), sources: srcOf(c.comps.map(x => x.r)),
    assumptions: [{ label: 'القيمة السوقية', value: 'متوسط رقمين بوزن متساوٍ: توقّع النموذج ووسيط القطع المشابهة' }, { label: 'النطاق', value: '80% من القطع المجرّبة في الحالة نفسها كان فرقها داخل هذا النطاق' }, { label: 'التقسيط', value: 'السعر كما أُعلن للمتر. الأقساط عليها فائدة منفصلة، فلا تحتاج تحويلًا إلى كاش' }, { label: 'ناصية أو شارع رئيسي', value: 'لا يغيّران الرقم: الإعلانات الرسمية لا تذكرهما' }] });
}
const mapRows = (kind, use) => kind === 'rent' ? Object.values(IND).map(x => ({ districtId: x.id, pocketId: null, units: 1000, ppu: x.year / 12, f: {} })) : use === U.ind ? Object.values(IND).map(x => ({ districtId: x.id, pocketId: null, units: 1000, ppu: x.ppu, f: {} })) : plots.filter(p => p.use === use).map(p => ({ districtId: p.districtId, pocketId: null, units: p.units || 500, ppu: p.ppu, f: {}, t: p.t, src: p.src }));
return { USES, SHORT, cities, CITY, plots, rows, industrial: DATA.industrial, IND, usufruct: usu, offers: DATA.offers, valuate, evaluate, mapRows, dateMax: plots.map(p => p.date).sort().pop() };
});
