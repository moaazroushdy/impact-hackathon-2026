/* شاشة خريطة الأسعار: محافظة ← مدينة ← حي. الفلتر والخريطة والقائمة تعرض الاختيار نفسه دائمًا */
window.MuqayyimPages = window.MuqayyimPages || {};
window.MuqayyimPages.map = function (ctx) {
'use strict';
const { E, S, $, esc, n0, trim, short, pct, fdate, sig3, seg, evTag, TYPE_OPTS, KIND_OPTS, showTip, hideTip, newValuation, DEF, ptSrc, fmonth, ICON } = ctx;
const rent = window.MuqayyimPages.rent(ctx), GEO = window.MuqayyimGeo, ALL = 'كل المحافظات';
const ads = (n, real) => real === 'official' ? (n === 1 ? 'سعر رسمي واحد' : n === 2 ? 'سعران رسميان' : n <= 10 ? `${n} أسعار رسمية` : `${n0(n)} سعرًا رسميًا`) : real
  ? (n === 1 ? 'إعلان واحد' : n === 2 ? 'إعلانان' : n <= 10 ? `${n} إعلانات` : `${n0(n)} إعلانًا`)
  : (n === 1 ? 'سجل واحد' : n === 2 ? 'سجلان' : n <= 10 ? `${n} سجلات` : `${n0(n)} سجلًا`);
const clsOf = (pm, v) => { let k = 0; for (const b of pm.breaks) if (v > b) k++; return k; };
const word = () => S.map.kind === 'rent' ? 'إيجار' : 'سعر';
const CLS = Object.keys(E.UNIT_CLS), CLS_OPTS = CLS.map(k => [k, E.UNIT_CLS[k][0]]), FORM_OF = { studio: { usage: 0, bed: 0, bath: 1 }, duplex: { usage: 1 }, town: { usage: 2 }, villa: { usage: 3 }, chalet: { usage: 4 } };
// نطاق السعر بلون الخريطة نفسه
const bandHTML = (pm, v) => { const k = clsOf(pm, v), b = pm.breaks; return `<span class="zband"><i class="sw c${k}" aria-hidden="true"></i>${k === 0 ? 'حتى ' + short(b[0]) : k === 4 ? 'أكثر من ' + short(b[3]) : `${short(b[k - 1])} إلى ${short(b[k])}`}</span>`; };
const rentReal = () => S.map.type === 'residential' && S.map.kind === 'rent';
// الأراضي: سعر كل استخدام وحده. والإيجار منشور للصناعي فقط
const isLand = () => S.map.type === 'land', useNow = () => S.map.kind === 'rent' ? '2' : S.map.lcls || '1', LAND_USES = ['1', '0', '6', '2', '3', '4', '5'];
const mapNow = () => E.priceMap(S.map.type, rentReal() ? 'sale' : S.map.kind, S.map.type === 'residential' ? S.map.cls : isLand() ? useNow() : '');
const num = x => x < 100 ? trim(+x.toFixed(1)) : n0(sig3(x));
const FO = S.map.folds = S.map.folds || {}, fo = id => ` id="${id}"${FO[id] ? ' open' : ''}`;   // الأقسام المطوية تبقى كما تركها المستخدم عند تغيير المكان
// إعلاناتنا في بعض الأحياء أبراج جديدة سعرها أكثر من مرة ونصف أعلى سعر معتاد منشور. نعرض المنشور أولًا، وسعرنا بجواره باسمه. والقاهرة (باقي المناطق) لا رقم واحد لها
const pubOf = (x, cls) => { if (S.map.type !== 'residential' || !x.ok || !x.cityId || x.rest) return null; const p = E.checkPoint(x.cityId, x.ar, cls || S.map.cls, { own: true, placeOnly: true }); return p && x.med > p.top * 1.5 ? p : null; };
const mixed = x => S.map.type === 'residential' && x.id === 'rcr', showMed = x => (pubOf(x) || x).med;

/* ---- الاختيار الحالي: المستوى، والعنصر المختار، وما بداخله */
function scope() {
  const M = S.map, pm = mapNow();
  const city = pm.cities.find(c => c.id === M.city) || null, gov = pm.govs.find(g => g.id === (city ? city.gov : M.gov)) || null;
  const places = city ? pm.places.filter(p => p.cityId === city.id) : [], place = places.find(p => p.id === M.place) || null;
  M.gov = gov ? gov.id : ''; M.city = city ? city.id : ''; M.place = place ? place.id : '';
  return {
    pm, gov, city, place, places, real: pm.real, off: !!pm.official, k: pm.official ? 'official' : pm.real, cities: gov ? pm.cities.filter(c => c.gov === gov.id) : [],
    sel: place || city || gov || Object.assign({ ar: pm.govs.length > 10 ? `${pm.govs.length} محافظة لها بيانات` : `${pm.govs.length} محافظات لها بيانات` }, pm.all), level: place ? 3 : city ? 2 : gov ? 1 : 0,
    unit: pm.real ? 'متر الوحدة السكنية' : pm.official ? 'متر الأرض' : pm.unit === 'م²' ? 'المتر' : pm.unit === 'غرفة' ? 'الغرفة' : 'متر الأرض',
    cls: pm.official ? 'أرض ' + E.land.SHORT[+pm.cls] : pm.real && E.UNIT_CLS[M.cls] ? E.UNIT_CLS[M.cls][0] : ''
  };
}
// المحافظة التي لها مدينة واحدة تُفتح على مدينتها مباشرة
function pick(gov, city, place) {
  const M = S.map; M.gov = gov || ''; M.city = city || ''; M.place = place || '';
  if (gov && !city) { const c = mapNow().cities.filter(x => x.gov === gov); if (c.length === 1) M.city = c[0].id; }
}
function up() { const s = scope(); if (s.place) pick(s.gov.id, s.city.id); else if (s.city && s.cities.length > 1) pick(s.gov.id); else pick(); }

/* ---- الفلتر */
function filtersHTML(s) {
  const M = S.map, opt = (v, t, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`;
  const label = x => rentReal() ? x.ar : `${x.ar} (${ads(x.n, s.k)}${x.ok ? '' : ' فقط'})`, byN = L => L.slice().sort((a, b) => b.n - a.n);
  const box = (id, name, inner, off) => `<div class="field"><label for="${id}">${name}</label><select id="${id}"${off ? ' disabled' : ''}>${inner}</select></div>`;
  return `<div class="panel mfilter">
    <div class="mf-row">${seg('mtype', TYPE_OPTS, M.type)}${seg('mkind', KIND_OPTS, M.kind)}${M.type === 'residential' && !rentReal() ? seg('mcls', CLS_OPTS, M.cls).replace('role="group"', 'role="group" aria-label="نوع الوحدة السكنية"') : ''}${evTag(s.off ? 'official' : s.real ? 'real' : 'sim', s.off ? 'أسعار طرح رسمية' : rentReal() ? 'إيجارات معروضة' : '')}</div>
    <div class="mf-sel">
      ${s.off ? box('m-use', 'استخدام الأرض', LAND_USES.map(u => opt(u, E.land.USES[+u], useNow())).join(''), M.kind === 'rent') : ''}
      ${box('m-gov', 'المحافظة', opt('', ALL, M.gov) + byN(s.pm.govs).map(g => opt(g.id, label(g), M.gov)).join(''), !s.pm.govs.length)}
      ${box('m-city', 'المدينة أو المنطقة', s.gov ? (s.cities.length > 1 ? opt('', 'كل المدن', M.city) : '') + byN(s.cities).map(c => opt(c.id, label(c), M.city)).join('') : opt('', 'اختر المحافظة أولًا', ''), !s.gov)}
      ${rentReal() ? box('m-rplace', 'الحي أو الكمبوند', s.city ? opt('', 'المدينة كلها', M.rplace || '') + rent.placeOpts(s.city.id).map(p => opt(p[0], p[1], M.rplace)).join('') : opt('', 'اختر المدينة أولًا', ''), !s.city) : s.off ? '' : box('m-place', 'الحي أو المجمّع', s.city ? opt('', 'كل الأحياء', M.place) + byN(s.places).sort((a, b) => a.rest - b.rest).map(p => opt(p.id, label(p), M.place)).join('') : opt('', 'اختر المدينة أولًا', ''), !s.city)}
      <button type="button" class="btn" id="m-reset"${s.level ? '' : ' disabled'}>امسح الاختيار</button>
    </div></div>`;
}

/* ---- بطاقة الاختيار الحالي */
function cardHTML(s) {
  const x = s.sel, pm = s.pm, rent = S.map.kind === 'rent', per = `جنيه${rent ? ' في الشهر' : ''}`, pub = s.place ? pubOf(x) : null, mix = mixed(x) && !s.place;
  const where = (s.cls ? s.cls + ' فقط، ' : '') + (s.place ? `${s.city.ar}، محافظة ${s.gov.ar}` : s.city ? `محافظة ${s.gov.ar}` : s.gov ? 'محافظة' : 'كل البيانات المتاحة');
  const rows = [];
  if (x.ok && !mix && x.p75 - x.p25 > .5) rows.push([pub ? 'نصف أسعار إعلاناتنا بين' : 'نصف الأسعار بين', `${num(x.p25)} و${num(x.p75)}`]);
  rows.push([s.k ? 'محسوب من' : 'سجلات تجريبية', s.k ? ads(x.n, s.k) : n0(x.n)]);
  const pt = s.real && !rent && s.city ? E.checkPoint(s.city.id, s.place && !s.place.rest ? s.place.ar : '', S.map.cls, { placeOnly: !!(s.place && !s.place.rest) }) : null;
  if (pub) rows.push(['سعر إعلاناتنا (أبراج جديدة)', num(x.med)]);
  if (pt && !pub && !mix) rows.push(['سعر منشور للمقارنة', `<span>${num(pt.med)}<br><small class="muted">${ptSrc(pt)}</small></span>`]);
  return `<div class="panel" id="zone-detail"><p class="muted small">${esc(where)}</p><h2 class="mname"><bdi>${esc(s.place && s.place.rest ? 'أماكن أخرى في ' + s.city.ar : x.ar)}</bdi></h2>
    ${mix ? '<p class="mfew"><b>لا يوجد سعر واحد لهذه المنطقة.</b> اختر الحي لترى سعره.</p>' : pub ? `<p class="mprice"><span>سعر منشور للمتر</span><b>${num(pub.med)}</b> ${per}</p><p class="mcalc">المصدر: ${ptSrc(pub)}.</p>` : x.ok ? `<p class="mprice"><span>${word()} ${s.unit}</span><b>${num(x.med)}</b> ${per}</p>${s.off ? `<p class="mcalc">${useNow() === '2' ? 'سعر محدد بقرار مجلس الوزراء للمصانع.' : 'سعر معلن من الجهة، وليس عقد بيع بين أفراد.'}</p>` : s.real ? '<p class="mcalc">سعر يطلبه البائع كاش. ليس سعر متر الأرض.</p>' : ''}` : `<p class="mfew">بيانات غير كافية: ${ads(x.n, s.k)} فقط، والحد الأدنى ${s.place ? pm.min.place : pm.min.city}.</p>`}
    <dl class="kv">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
    ${x.ok && !mix && pt && x.med > pt.top ? `<p class="note warn" id="m-high"><b>إعلاناتنا هنا أعلى من المعتاد المنشور.</b> ${x.inst * 2 >= x.n ? `${n0(x.inst)} من ${ads(x.n, true)} تُباع بالتقسيط، وأغلبها أبراج ومجمّعات جديدة.` : 'إعلاناتنا قليلة ولا تمثل كل العقارات هنا.'} لا تستخدمه لعقار عادي خارج كمبوند.</p>` : ''}
    ${s.place && s.place.inside && s.place.inside.length ? `<p class="note">يشمل مجمّع ${s.place.inside.map(id => `<bdi>${esc(E.P[id].ar)}</bdi>`).join(' و')}.</p>` : ''}
    ${s.place && s.place.same * 2 >= s.place.n ? `<p class="note warn" id="m-same">${n0(s.place.same)} من ${ads(s.place.n, true)} يتكرر فيها سعر المتر نفسه بالضبط، وقد تكون من بائع واحد. راجعها قبل الاعتماد عليها.</p>` : ''}
    ${s.place && s.place.rest ? `<p class="note">${s.real ? 'إعلانات' : 'سجلات'} لا تذكر الحي، أو في أحياء لها أقل من ${pm.min.place}.</p>` : ''}
    ${s.city && s.city.ok ? '<div class="actions"><button class="btn sm primary" type="button" id="zone-val">قيّم عقارًا هنا</button></div>' : ''}</div>`;
}

/* ---- القائمة: ما بداخل الاختيار الحالي */
function listHTML(s) {
  const pm = s.pm;
  const row = (x, kind, on) => `<li><button type="button" class="mrow${on ? ' on' : ''}" data-go="${kind}" data-id="${esc(x.id)}"${on ? ' aria-current="true"' : ''}><i class="sw ${x.ok && !mixed(x) ? 'c' + clsOf(pm, showMed(x)) : 'nd'}" aria-hidden="true"></i><span class="nm"><bdi>${esc(x.ar)}</bdi><small>${pubOf(x) ? `منشور. إعلاناتنا ${num(x.med)} لأبراج جديدة` : x.ok ? '' : 'بيانات غير كافية: ' + ads(x.n, s.k)}</small></span><b>${mixed(x) ? '<small>حسب الحي</small>' : x.ok ? num(showMed(x)) : '—'}</b></button></li>`;
  const head = (t, sub) => `<div class="phead"><h2>${t}</h2><span class="sub">${sub}</span></div>`, per = 'من الأغلى إلى الأرخص.';
  if (!s.city || s.off) {
    const L = (s.gov ? s.cities : pm.govs).slice().sort((a, b) => b.ok - a.ok || b.med - a.med);
    return `<div class="panel mlist">${head(s.gov ? `مدن ${esc(s.gov.ar)}` : 'المحافظات', per)}<ul>${L.map(x => row(x, s.gov ? 'city' : 'gov', s.city === x)).join('')}</ul></div>`;
  }
  const zs = pm.zones.filter(z => z.cityId === s.city.id), few = s.places.filter(p => !p.ok), many = zs.length > 1;
  return `<div class="panel mlist">${head(`أحياء ${esc(s.city.ar)}`, many ? 'كل منطقة متجانسة تضم أماكن متقاربة في السعر.' : per)}
    ${zs.map(z => `${many ? `<h3>منطقة متجانسة ${z.no}<small>${z.places.every(id => pubOf(pm.places.find(q => q.id === id))) ? 'إعلاناتنا لا تمثلها' : 'نحو ' + num(z.med)}</small></h3>` : ''}<ul>${z.places.map(id => { const p = pm.places.find(q => q.id === id); return row(p, 'place', s.place === p); }).join('')}</ul>`).join('')}
    ${few.length ? `<ul>${few.map(p => row(p, 'place', s.place === p)).join('')}</ul>` : ''}</div>`;
}

/* ---- الخريطة: البطاقات التي تظهر فوقها في كل مستوى */
function marks(s) {
  if (s.city) {
    if (s.off && s.city.lat == null) return [];
    const P = s.places.filter(p => p.lat != null && !p.rest);
    return P.length ? P.map(p => ({ x: p, kind: 'place', lat: p.lat, lng: p.lng, on: s.place === p })) : [{ x: s.city, kind: 'here', lat: s.city.lat, lng: s.city.lng, on: !s.place }];
  }
  if (s.gov) return s.cities.filter(c => c.lat != null).map(c => ({ x: c, kind: 'city', lat: c.lat, lng: c.lng }));
  return s.pm.govs.map(g => {
    const C = s.pm.cities.filter(c => c.gov === g.id && c.lat != null), N = C.reduce((a, c) => a + c.n, 0);
    return { x: g, kind: 'gov', lat: C.reduce((a, c) => a + c.lat * c.n, 0) / N, lng: C.reduce((a, c) => a + c.lng * c.n, 0) / N };
  }).filter(m => m.lat === m.lat);
}
const tagInner = (s, x) => `<i class="${x.ok && !mixed(x) ? 'c' + clsOf(s.pm, showMed(x)) : 'nd'}" aria-hidden="true"></i><span><bdi>${esc(x.ar)}</bdi></span><b>${mixed(x) ? 'حسب الحي' : x.ok ? num(showMed(x)) : 'بيانات غير كافية'}</b>`;
function mapHTML(s) {
  const title = s.off ? `${word()} متر الأرض${s.city ? ' في ' + esc(s.city.ar) : s.gov ? ' في مدن ' + esc(s.gov.ar) : ' في كل محافظة'}` : s.city ? `${word()} ${s.unit} في أحياء ${esc(s.city.ar)}` : s.gov ? `${word()} ${s.unit} في مدن ${esc(s.gov.ar)}` : `${word()} ${s.unit} في كل محافظة`;
  const off = s.off ? (s.city ? [s.city] : s.gov ? s.cities : []).filter(c => c.lat == null) : s.places.filter(p => p.lat == null || p.rest), only = s.city && !s.off && marks(s)[0].kind === 'here';
  const back = s.level === 3 ? s.city.ar : s.city && s.cities.length > 1 ? s.gov.ar : ALL;
  const hint = s.level === 0 ? 'اضغط على محافظة لترى مدنها.' : s.off ? (s.city ? 'القطع المعلنة ومصدرها في الجدول أسفل الخريطة.' : 'اضغط على مدينة لترى القطع المعلنة فيها.') : s.level === 1 ? 'اضغط على مدينة لترى أحياءها.' : only ? 'المصدر لا يحدد مواقع الأحياء هنا. اختر الحي من أسفل الخريطة.' : 'اضغط على حي لترى تفاصيل سعره.';
  const b = s.pm.breaks, scale = b.length ? `<span class="mscale">الأرخص ${[0, 1, 2, 3, 4].map(i => `<i class="c${i}" aria-hidden="true"></i>${i < 4 ? `<em>${short(b[i])}</em>` : ''}`).join('')} الأغلى</span>` : '';
  return `<div class="mapbox"><div class="mhead"><div><h2>${title}</h2><p>${hint}</p></div>${s.level ? `<button type="button" class="btn sm" id="m-up">رجوع إلى ${esc(back)}</button>` : ''}</div>
    <div class="mcanvas" id="mcanvas"></div>
    ${off.length ? `<div class="moff"><span>${s.off ? 'لم نجد إحداثياتها:' : 'بلا موقع محدد في المصدر:'}</span>${off.map(p => `<button type="button" class="mtag flat${s.place === p || s.city === p ? ' on' : ''}" data-go="${s.off ? 'city' : 'place'}" data-id="${esc(p.id)}">${tagInner(s, p)}</button>`).join('')}</div>` : ''}
    <div class="mlegend">${scale}<span><i class="sw nd" aria-hidden="true"></i>بلا بيانات كافية</span></div></div>`;
}

/* ---- رسم الحدود ثم توزيع البطاقات دون تراكب */
const ring = (r, f) => { let x = 0, y = 0, d = ''; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; const p = f(y / 1000, x / 1000); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d + 'Z'; };
function frame(s, mk) {
  if (!s.gov || !mk.length) return { lat0: 21.9, lat1: 33.2, lng0: 24.5, lng1: 37.1 };
  const la = mk.map(m => m.lat), ln = mk.map(m => m.lng), span = !s.city ? .34 : mk[0].kind === 'here' ? .6 : .24, a = { lat0: Math.min(...la), lat1: Math.max(...la), lng0: Math.min(...ln), lng1: Math.max(...ln) };
  const gy = Math.max(0, span - (a.lat1 - a.lat0)) / 2, gx = Math.max(0, span - (a.lng1 - a.lng0)) / 2;
  a.lat0 -= gy; a.lat1 += gy; a.lng0 -= gx; a.lng1 += gx; return a;
}
// مواضع مفضّلة لبطاقات المحافظات المتقاربة في شمال مصر، بالنسبة إلى موقع المحافظة (بكسل)
const PREF = { 'القاهرة': [16, -70], 'الجيزة': [-74, 34], 'السويس': [70, 30], 'الإسكندرية': [-8, -58], 'القليوبية': [-58, -88], 'الشرقية': [82, -58], 'مطروح': [-30, 48], 'البحر الأحمر': [-70, 30] };
function spreadTags(T, W, H) {
  const push = (p, q, ox, oy) => { if (ox < oy) { const d = (p.x < q.x ? -1 : 1) * ox / 2; p.x += d; q.x -= d; } else { const d = (p.y < q.y ? -1 : 1) * oy / 2; p.y += d; q.y -= d; } };
  for (let it = 0; it < 500; it++) {
    if (it < 380) for (const t of T) { t.x += (t.hx - t.x) * .03; t.y += (t.hy - t.y) * .03; }
    for (let i = 0; i < T.length; i++) {
      const t = T[i];
      for (let j = i + 1; j < T.length; j++) { const q = T[j], ox = (t.w + q.w) / 2 + 6 - Math.abs(t.x - q.x), oy = (t.h + q.h) / 2 + 6 - Math.abs(t.y - q.y); if (ox > 0 && oy > 0) push(t, q, ox, oy); }
      if (it < 440) for (const q of T) { if (q === t) continue; const ox = t.w / 2 + 7 - Math.abs(t.x - q.ax), oy = t.h / 2 + 7 - Math.abs(t.y - q.ay); if (ox > 0 && oy > 0) t.y += (t.y < q.ay ? -1 : 1) * oy * .3; }   // لا تغطي البطاقة نقطة مكان آخر
    }
    for (const t of T) { t.x = Math.max(t.w / 2 + 4, Math.min(W - t.w / 2 - 4, t.x)); t.y = Math.max(t.h / 2 + 4, Math.min(H - t.h / 2 - 26, t.y)); }
  }
}
function draw(root, s) {
  const box = $('#mcanvas', root); if (!box) return;
  const W = Math.max(280, box.clientWidth), small = W < 560, mk = marks(s), H = small ? (mk.length > 12 ? 640 : 430) : 560, a = frame(s, mk);
  const kx = Math.cos((a.lat0 + a.lat1) / 2 * Math.PI / 180), px = s.gov ? (small ? 64 : 110) : 8, py = s.gov ? 62 : 8;
  const k = Math.min((W - 2 * px) / ((a.lng1 - a.lng0) * kx), (H - 2 * py) / (a.lat1 - a.lat0)), cx = (a.lng0 + a.lng1) / 2, cy = (a.lat0 + a.lat1) / 2;
  const XY = (lat, lng) => [W / 2 + (lng - cx) * kx * k, H / 2 - (lat - cy) * k];
  const byId = {}; s.pm.govs.forEach(g => { byId[g.id] = g; });
  let land = '', names = [];
  const detailed = new Set(s.gov ? GEO.areas.map(q => q.g) : []);
  for (const g of GEO.govs) { if (detailed.has(g.ar)) continue; const d = g.r.map(r => ring(r, XY)).join(''), o = byId[g.ar]; land += s.gov ? `<path class="land" d="${d}"/>` : `<path class="gv ${!o ? 'none' : o.ok ? 'c' + clsOf(s.pm, o.med) : 'nd'}" data-g="${esc(g.ar)}" d="${d}"/>`; }
  if (s.gov) for (const q of GEO.areas) { land += `<path class="dst${q.g === s.gov.id ? ' in' : ''}" d="${q.r.map(r => ring(r, XY)).join('')}"/>`; if (q.n) { const p = XY(q.c[1], q.c[0]); if (p[0] > 40 && p[0] < W - 40 && p[1] > 16 && p[1] < H - 10) names.push({ n: q.n, p }); } }
  const seas = s.gov || small ? [] : [[32.5, 27.2, 'البحر المتوسط'], [25.2, 35.9, 'البحر الأحمر']];
  const bar = [200, 100, 50, 20, 10, 5, 2, 1].find(v => v / 111.3 * k < W * .22) || 1, bw = bar / 111.3 * k;
  box.style.height = H + 'px';
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${land}<g class="nms"></g>${seas.map(q => { const p = XY(q[0], q[1]); return `<text class="sea" x="${p[0].toFixed(0)}" y="${p[1].toFixed(0)}">${q[2]}</text>`; }).join('')}<g class="lds"></g><g class="scl" transform="translate(14 ${H - 10})"><path d="M0 -5V0H${bw.toFixed(0)}V-5"/><text x="${(bw / 2).toFixed(0)}" y="-7">${bar} كم</text></g></svg>`
    + mk.map((m, i) => `<button type="button" class="mtag${m.on ? ' on' : ''}${m.x.ok ? '' : ' few'}" data-i="${i}" data-go="${m.kind}" data-id="${esc(m.x.id)}">${tagInner(s, m.x)}</button>`).join('');
  const T = mk.map((m, i) => { const el = $(`.mtag[data-i="${i}"]`, box), p = XY(m.lat, m.lng), w = el.offsetWidth, h = el.offsetHeight; const o = m.kind === 'gov' && PREF[m.x.id], hx = p[0] + (o ? o[0] : i % 2 ? .6 : -.6), hy = p[1] + (o ? o[1] : -h / 2 - 9); return { el, m, ax: p[0], ay: p[1], w, h, hx, hy, x: hx, y: hy }; });
  spreadTags(T, W, H);
  $('.lds', box).innerHTML = T.map(t => {
    const l = t.x - t.w / 2, r = t.x + t.w / 2, u = t.y - t.h / 2, d = t.y + t.h / 2; t.el.style.left = l.toFixed(1) + 'px'; t.el.style.top = u.toFixed(1) + 'px';
    const ex = Math.max(l, Math.min(r, t.ax)), ey = Math.max(u, Math.min(d, t.ay));
    return `<path d="M${t.ax.toFixed(1)} ${t.ay.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}"/><circle cx="${t.ax.toFixed(1)}" cy="${t.ay.toFixed(1)}" r="4.5"${t.m.on ? ' class="on"' : ''}/>`;
  }).join('');
  // أسماء الأقسام في الخلفية للاسترشاد، في الأماكن الخالية فقط
  const busy = T.map(t => [t.x - t.w / 2, t.y - t.h / 2, t.x + t.w / 2, t.y + t.h / 2]).concat(T.map(t => [t.ax - 5, t.ay - 5, t.ax + 5, t.ay + 5]), [[0, H - 34, bw + 40, H]]), shown = new Set(mk.map(m => m.x.ar));
  const far = q => Math.hypot(q.p[0] - W / 2, q.p[1] - H / 2);
  $('.nms', box).innerHTML = names.sort((p, q) => far(p) - far(q)).map(q => {
    const w = q.n.length * 6.4 + 8, r = [q.p[0] - w / 2, q.p[1] - 14, q.p[0] + w / 2, q.p[1] + 5];
    if (shown.has(q.n) || busy.some(o => r[0] < o[2] + 4 && r[2] > o[0] - 4 && r[1] < o[3] + 4 && r[3] > o[1] - 4)) return '';
    shown.add(q.n); busy.push(r); return `<text x="${q.p[0].toFixed(0)}" y="${q.p[1].toFixed(0)}">${esc(q.n)}</text>`;
  }).join('');
}

/* ---- جدول السعر: كل مكان في صف، وكل نوع وحدة في عمود */
function tableHTML(s) {
  if (!s.real) return '';
  const kind = 'sale', rent = false, maps = {}; CLS.forEach(k => { maps[k] = E.priceMap('residential', kind, k); });
  const base = E.priceMap('residential', kind, ''), cities = (s.city ? [s.city.id] : base.cities.filter(c => !s.gov || c.gov === s.gov.id).sort((a, b) => b.n - a.n).map(c => c.id)), B = id => base.cities.find(c => c.id === id);
  const nOf = (x, k) => (x.mix.find(m => m[0] === k) || [0, 0])[1], cols = CLS.filter(k => cities.some(id => nOf(B(id), k)));
  const cell = (x, k, hit, pt) => { const n = nOf(x, k), o = hit && hit.ok, off = o && pt && Math.abs(Math.log(hit.med / pt.med)) > .22; const far = o && pubOf(hit, k); if (far) return `<td data-l="${E.UNIT_CLS[k][0]}"><span><b>${num(far.med)}</b><small>منشور</small><small class="alt off">إعلاناتنا: ${num(hit.med)} لأبراج جديدة</small></span></td>`; return `<td data-l="${E.UNIT_CLS[k][0]}"${n || pt ? '' : ' class="none"'}><span>${o ? `<b>${num(hit.med)}</b><small>${ads(hit.n, true)}</small>` : n ? `<em>غير كافٍ (${n})</em>` : '<em>—</em>'}${pt && !rent ? `<small class="alt${off ? ' off' : ''}">منشور: ${num(pt.med)}</small>` : ''}</span></td>`; };
  const rt = (id, place, k) => E.points().filter(p => p.src === 'Retalista' && p.cityId === id && p.place === place && p.cls === k).sort((a, b) => a.month < b.month ? 1 : -1)[0];
  const body = cities.map(id => {
    const c = B(id), P = s.gov ? base.places.filter(p => p.cityId === id && !p.rest && p.n >= base.min.place).sort((a, b) => b.n - a.n) : [];
    return `<tr class="city"><th scope="row"><bdi>${esc(c.ar)}</bdi>${id === 'rcr' ? '<small>أماكن متباعدة السعر: انظر كل حي</small>' : ''}</th>${cols.map(k => id === 'rcr' ? `<td data-l="${E.UNIT_CLS[k][0]}" class="none"><span><em>${nOf(c, k) ? 'حسب الحي' : '—'}</em></span></td>` : cell(c, k, maps[k].cities.find(x => x.id === id), rt(id, '', k))).join('')}</tr>`
      + P.map(p => `<tr class="place"><th scope="row"><bdi>${esc(p.ar)}</bdi></th>${cols.map(k => cell(p, k, maps[k].places.find(x => x.id === p.id), rt(id, p.ar, k))).join('')}</tr>`).join('');
  }).join('');
  // أماكن لا نملك لها إعلانات كافية، ولها سعر منشور أو مجمّع من مصدر آخر
  const ours = new Set(base.places.filter(p => !p.rest).map(p => p.cityId + p.ar)), gid = id => E.D[id].gov, X = !s.gov || rent ? [] : E.points().filter(p => p.place && gid(p.cityId) === s.gov.id && (!s.city || p.cityId === s.city.id) && !ours.has(p.cityId + p.place));
  const names = Array.from(new Set(X.map(p => p.place))), newest = (nm, k) => X.filter(p => p.place === nm && p.cls === k).sort((a, b) => a.month < b.month ? 1 : -1)[0], xc = CLS.filter(k => X.some(p => p.cls === k)), order = nm => Math.max.apply(null, X.filter(p => p.place === nm).map(p => p.n));
  const months = Array.from(new Set(names.flatMap(nm => xc.map(k => newest(nm, k)).filter(Boolean)).map(p => p.month + '|' + p.src))).sort().reverse().map(x => E.points().find(p => p.month + '|' + p.src === x));
  return `<details class="panel fold"${fo('m-table')}><summary><h2>السعر حسب المكان ونوع الوحدة${s.gov ? ' في ' + esc(s.city ? s.city.ar : s.gov.ar) : ''}</h2></summary><p class="small muted">${rent ? 'إيجار' : 'سعر'} المتر بالجنيه${rent ? ' في الشهر' : ''}.${s.gov ? '' : ' اختر محافظة من أعلى لترى أحياءها.'}</p>
    <div class="scroll"><table class="tbl cards ptab"><thead><tr><th scope="col">المكان</th>${cols.map(k => `<th scope="col">${E.UNIT_CLS[k][0]}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>
    <p class="note">${rent ? '' : 'السطر «منشور» من <a href="https://www.retalista.com/prices/" target="_blank" rel="noopener noreferrer">تقرير Retalista</a>، نوفمبر 2026. لونه برتقالي إذا ابتعد عن سعرنا بأكثر من الخُمس. الفيلات عندهم تشمل التاون هاوس. '}«غير كافٍ» يعني أقل من ${base.min.city} إعلانات للمدينة أو ${base.min.place} للحي.</p>
    ${names.length ? `<div id="m-extra"><h3 class="h3">أماكن أخرى من مصادر منشورة فقط</h3><p class="small muted">إعلاناتنا عنها لا تكفي لتقدير. المصدر: ${months.map(ptSrc).join(' · ')}. الأقدم قد يكون أقل من سعر اليوم.</p>
      <div class="scroll"><table class="tbl cards ptab"><thead><tr><th scope="col">المكان</th>${xc.map(k => `<th scope="col">${E.UNIT_CLS[k][0]}</th>`).join('')}</tr></thead><tbody>${names.sort((a, b) => order(b) - order(a)).map(nm => `<tr class="place"><th scope="row">${esc(nm)}</th>${xc.map(k => { const p = newest(nm, k); return `<td data-l="${E.UNIT_CLS[k][0]}"${p ? '' : ' class="none"'}><span>${p ? `<b>${num(p.med)}</b><small>${ads(p.n, true)}، ${fmonth(p.month)}</small>` : '<em>—</em>'}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>` : ''}</details>`;
}
/* ---- تغيّر السعر بالشهور: بين شهرين من المصدر نفسه فقط */
function trendHTML(s) {
  if (!s.real) return '';
  const cls = S.map.cls, L = s.city ? E.priceSeries(s.city.id, cls).filter(x => !s.place || s.place.rest ? true : x.place === s.place.ar) : [];
  const line = x => { if (x.points.length < 3) return ''; const v = x.points.map(p => p.med), a = Math.min(...v), b = Math.max(...v), X = i => 8 + i * 184 / (v.length - 1), Y = y => 40 - (b === a ? 16 : (y - a) / (b - a) * 32); return `<svg class="spark" viewBox="0 0 200 48" role="img" aria-label="من ${n0(v[0])} إلى ${n0(v[v.length - 1])}"><polyline points="${v.map((y, i) => (200 - X(i)).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ')}"/><circle cx="${(200 - X(v.length - 1)).toFixed(1)}" cy="${Y(v[v.length - 1]).toFixed(1)}" r="4"/></svg>`; };
  return `<details class="panel fold"${fo('m-trend')}><summary><h2>تغيّر السعر بالشهور</h2></summary>${!s.city ? '<p class="muted">اختر مدينة من أعلى لترى أسعارها الشهرية.</p>' : !L.length ? `<p class="muted">لا توجد أسعار شهرية لـ${E.UNIT_CLS[cls][0]} ${esc(s.city.ar)}.</p>` : `<div class="scroll"><table class="tbl cards" id="trend-table"><thead><tr><th>المكان</th><th>المصدر</th><th>سعر المتر في كل شهر</th><th>التغيّر</th></tr></thead><tbody>${L.map(x => `<tr><td data-l="المكان">${esc(x.place || s.city.ar)}</td><td data-l="المصدر">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><bdi>${esc(x.src.includes('Kaggle') ? 'Kaggle' : x.src)}</bdi></a>` : `<bdi>${esc(x.src)}</bdi>`}</td><td data-l="سعر المتر"><span>${x.points.map(p => `${fmonth(p.month)}: <b>${n0(p.med)}</b> <small class="muted">(${n0(p.n)})</small>`).join('<br>')}${line(x)}</span></td><td data-l="التغيّر">${x.change == null ? '<span class="muted small">يحتاج شهرًا ثانيًا من المصدر نفسه</span>' : `<b>${pct(x.change)}</b>`}</td></tr>`).join('')}</tbody></table></div>`}
    <p class="note">التغيّر بين شهرين من المصدر نفسه فقط. بين القوسين عدد الإعلانات. <a href="#sources/monthly">أضف أسعار شهر جديد</a>.</p></details>`;
}

/* ---- الأراضي: الأسعار المعلنة نفسها بمصدرها */
function landHTML(s) {
  const L = E.land, use = +useNow(), ids = new Set((s.city ? [s.city] : s.gov ? s.cities : s.pm.cities).map(c => c.id)), out = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`, rent = S.map.kind === 'rent';
  const R = use === 2 ? Object.values(L.IND).filter(x => ids.has(x.id)).map(x => ({ c: x.id, t: 'أرض مصنع', ppu: rent ? x.year / 12 : x.ppu, u: x.via.url, s: L.industrial.ar, via: x.via.via, d: L.industrial.date })) : L.plots.filter(p => p.use === use && ids.has(p.districtId)).map(p => ({ c: p.districtId, t: p.t, a: p.units, ppu: p.ppu, u: p.src.url, s: p.src.ar, via: p.src.via, d: p.date }));
  R.sort((a, b) => b.ppu - a.ppu);
  const body = `<div class="scroll"><table class="tbl cards" id="land-list"><thead><tr><th>المدينة</th><th>القطعة</th>${use === 2 ? '' : '<th class="n">المساحة</th>'}<th class="n">${rent ? 'إيجار المتر في الشهر' : 'سعر المتر'}</th><th>المصدر</th></tr></thead><tbody>${R.map(r => `<tr><td data-l="المدينة">${esc(L.CITY[r.c].ar)}</td><td data-l="القطعة">${esc(r.t)}</td>${use === 2 ? '' : `<td data-l="المساحة" class="n">${r.a ? n0(r.a) + ' م²' : '—'}</td>`}<td data-l="سعر المتر" class="n"><b>${rent ? trim(r.ppu) : n0(r.ppu)}</b></td><td data-l="المصدر"><span>${out(r.u, r.s)}<br><small class="muted">${esc(r.via)}، ${fdate(r.d)}</small></span></td></tr>`).join('')}</tbody></table></div>`;
  const t = `الأسعار المعلنة${s.gov ? ' في ' + esc(s.city ? s.city.ar : s.gov.ar) : ''} (${R.length})`;
  return (s.city ? `<div class="panel"><div class="phead"><h2>${t}</h2></div>${body}</div>` : `<details class="panel fold"${fo('m-land')}><summary><h2>${t}</h2></summary>${body}</details>`) + `<details class="panel fold"${fo('m-how')}><summary><h2>كيف حُسبت هذه الأسعار؟</h2></summary><ul class="mhow">
    <li><b>السعر</b> هو الوسيط للأسعار الرسمية المعلنة لهذا الاستخدام في المدينة. لو كان سعرًا واحدًا يظهر كما هو.</li>
    <li><b>كل استخدام وحده:</b> سعر أرض المصنع لا يُقارن بسعر الأرض التجارية.</li>
    <li><b>كل مدينة منطقة واحدة هنا،</b> لأن الأسعار المعلنة للمدينة قليلة.</li>
    <li><b>المدن والمحافظات الرمادية</b> لم نجد لها سعرًا رسميًا منشورًا لهذا الاستخدام.</li>
    ${rent ? '<li><b>الإيجار</b> هو مقابل حق الانتفاع السنوي في القرار ÷ 12. لا إيجار رسميًا منشورًا لباقي الاستخدامات.</li>' : ''}
    <li><b>حدود الخريطة</b> مبسّطة للعرض، من <a href="${esc(GEO.url)}" target="_blank" rel="noopener noreferrer"><bdi>geoBoundaries</bdi></a>. المحافظات ومواقع المدن: مساهمو <bdi>OpenStreetMap</bdi>، رخصة <bdi>ODbL</bdi>.</li></ul></details>`;
}
/* ---- كل المناطق المتجانسة، وشرح الحساب */
function foldsHTML(s) {
  if (s.off) return landHTML(s);
  const pm = s.pm, real = s.real, nm = id => pm.places.find(p => p.id === id).ar, ids = new Set((s.city ? [s.city] : s.gov ? s.cities : pm.cities).map(c => c.id)), zs = pm.zones.filter(z => ids.has(z.cityId));
  return `<details class="panel fold"${fo('m-zones')}><summary><h2>كل المناطق المتجانسة${s.gov ? ' في ' + esc(s.city ? s.city.ar : s.gov.ar) : ''} (${zs.length})</h2></summary>
    <div class="scroll"><table class="tbl cards"><thead><tr><th>المنطقة</th><th>تضم</th>${s.pm.breaks.length ? '<th>نطاق السعر</th>' : ''}<th class="n">${word()} ${s.unit}</th><th class="n">${real ? 'الإعلانات' : 'السجلات'}</th></tr></thead><tbody>${zs.map(z => `<tr><td data-l="المنطقة">${esc(z.name)}</td><td data-l="تضم"><span>${z.places.map(id => `<bdi>${esc(nm(id))}</bdi>`).join('، ')}</span></td>${s.pm.breaks.length ? `<td data-l="نطاق السعر">${bandHTML(s.pm, z.med)}</td>` : ''}<td data-l="${word()} ${s.unit}" class="n"><b>${num(z.med)}</b></td><td data-l="${real ? 'الإعلانات' : 'السجلات'}" class="n">${n0(z.n)}</td></tr>`).join('')}</tbody></table></div>${s.pm.breaks.length ? '<p class="note">نطاق السعر بألوان الخريطة نفسها، ويتغير مع البيانات. ليس تصنيفًا رسميًا لجودة المباني.</p>' : ''}</details>
  <details class="panel fold"${fo('m-how')}><summary><h2>كيف حُسبت هذه الأسعار؟</h2></summary><ul class="mhow">
    <li><b>السعر</b> هو الوسيط: نصف ${real ? 'الإعلانات' : 'السجلات'} أقل منه ونصفها أعلى. ${real ? 'هي أسعار عرض كاش بعد تحويل التقسيط، وليست أسعار بيع تمت.' : 'السجلات تجريبية تعرض طريقة العمل، وليست أسعار سوق.'}</li>
    ${real ? '<li><b>سعر متر الوحدة السكنية</b> = سعر الوحدة كاش ÷ مساحتها المذكورة في الإعلان. المصدر لا يحدد هل المساحة صافية أم إجمالية.</li><li><b>لماذا تبدو بعض الأسعار عالية؟</b> أغلب إعلاناتنا في كمبوندات ومدن جديدة. لذلك نعرض بجوارها سعرًا منشورًا من مصدر آخر.</li>' : ''}
    <li><b>المنطقة المتجانسة</b> تضم أماكن في المدينة نفسها، لا يبعد سعرها عن وسيط المجموعة أكثر من نحو ${trim(pm.band * 100)}%. هذا الحد إعداد في النموذج الأولي تقرره الجهة.</li>
    <li><b>بيانات غير كافية:</b> المدينة التي لها أقل من ${pm.min.city} ${real ? 'إعلانات' : 'سجلات'}، والحي الذي له أقل من ${pm.min.place}.</li>
    <li><b>المحافظات الرمادية</b> لا توجد لها بيانات في المصدر. ولون المحافظة من المدن المتاحة فيها فقط، لا من كل مدنها.</li>
    <li><b>حدود الخريطة</b> مبسّطة للعرض، من <a href="${esc(GEO.url)}" target="_blank" rel="noopener noreferrer"><bdi>geoBoundaries</bdi></a>. الأقسام: الجهاز المركزي للتعبئة العامة والإحصاء عبر <bdi>OCHA</bdi>، رخصة <bdi>CC BY 3.0 IGO</bdi>. المحافظات: مساهمو <bdi>OpenStreetMap</bdi>، رخصة <bdi>ODbL</bdi>.</li></ul></details>`;
}

let onResize = null;
function vMap(root) {
  const s = scope(), M = S.map, again = focus => { hideTip(); vMap(root); const e = focus && ($(focus, root) || $('#m-gov', root)); if (e) e.focus({ preventScroll: true }); };
  if (!s.pm.cities.length) root.innerHTML = filtersHTML(s) + `<div class="empty"><h2>لا توجد خريطة لهذا الاختيار</h2><p>${M.type === 'hotel' && M.kind === 'rent' ? 'لا توجد سجلات إيجار للفنادق. القيمة الإيجارية للفندق تُحسب من دخله في شاشة «تقييم عقار».' : 'لا توجد بيانات كافية.'}</p></div>`;
  else if (rentReal()) root.innerHTML = filtersHTML(s) + rent.html(s);
  else root.innerHTML = filtersHTML(s) + `
    <div class="map-layout">${mapHTML(s)}<div class="stack">${cardHTML(s)}${listHTML(s)}</div></div>${tableHTML(s)}${trendHTML(s)}${foldsHTML(s)}`;
  if (rentReal()) rent.wire(root, s, again); else draw(root, s);
  if (!rentReal() && document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (root.isConnected) draw(root, scope()); });
  root.onchange = ev => { const v = ev.target.value, id = ev.target.id; if (id === 'm-use') { const c = M.city, g = M.gov; M.lcls = v; pick(g, c); scope(); again('#m-use'); return; } if (['m-gov', 'm-city'].includes(id)) rent.reset(); if (id === 'm-gov') pick(v); else if (id === 'm-rplace') { rent.reset(); M.rplace = v; } else if (id === 'm-city') pick(M.gov, v); else if (id === 'm-place') pick(M.gov, M.city, v); else return; again('#' + id); };
  root.onclick = ev => {
    const sm = ev.target.closest('summary'); if (sm && sm.parentNode.id) { FO[sm.parentNode.id] = !sm.parentNode.open; return; }
    const b = ev.target.closest('button'), g = ev.target.dataset && ev.target.dataset.g;
    if (g && s.pm.govs.some(x => x.id === g)) { pick(g); again('#m-up'); return; }
    if (!b) return;
    if (b.id === 'm-reset') { pick(); rent.reset(); again('#m-gov'); }
    else if (b.id === 'm-up') { up(); again('#m-up'); }
    else if (b.id === 'zone-val') { const c = s.city, z = s.place && s.place.zoneId; newValuation(); Object.assign(S.form, { type: M.type, gov: c.gov, districtId: c.id, pocketId: z || null, units: DEF[M.type].units, f: Object.assign({}, DEF[M.type].f, M.type === 'residential' && FORM_OF[M.cls], isLand() && { usage: +useNow() }) }); location.hash = 'valuation'; }
    else if (b.dataset.go) {
      const id = b.dataset.id, kind = b.dataset.go, side = b.closest('.mapbox') ? '.mapbox' : '.mlist';
      if (kind === 'gov') pick(id); else if (kind === 'city') pick(M.gov, id); else if (kind === 'place') pick(M.gov, M.city, M.place === id ? '' : id); else return;
      again(kind === 'place' ? `${side} [data-id="${CSS.escape(id)}"]` : '#m-up');
    }
  };
  root.onmousemove = ev => {
    const g = ev.target.dataset && ev.target.dataset.g; if (!g) { hideTip(); return; }
    const o = s.pm.govs.find(x => x.id === g);
    showTip(`<b>${esc(g)}</b>${!o ? 'لا توجد بيانات في المصدر' : !o.ok ? 'بيانات غير كافية: ' + ads(o.n, s.k) : `${word()} ${s.unit}: ${num(o.med)} جنيه<br>من: ${s.pm.cities.filter(c => c.gov === g).map(c => esc(c.ar)).join('، ')}`}`, ev);
  };
  root.onmouseleave = hideTip;
  if (onResize) removeEventListener('resize', onResize);
  let t; onResize = () => { clearTimeout(t); t = setTimeout(() => { if (root.isConnected && !rentReal()) draw(root, scope()); }, 120); }; addEventListener('resize', onResize);
}
// يفتح الخريطة على مكان العقار الذي صدر قراره
vMap.focus = v => {
  const M = S.map, id = v.district.id, zone = v.subject.pocketId; M.type = v.type; M.kind = 'sale'; M.cls = v.type === 'residential' ? E.clsOfUnit(v.subject.f) : 'apt'; if (v.type === 'land') M.lcls = String(v.subject.f.usage);
  const p = v.type !== 'land' && zone && E.priceMap(M.type, 'sale', v.type === 'residential' ? M.cls : '').places.find(x => x.cityId === id && (x.zoneId === zone || (x.inside || []).includes(zone))); pick(E.D[id].gov, id, p ? p.id : '');
};
return vMap;
};
