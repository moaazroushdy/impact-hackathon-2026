/* يحسب من إعلانات إيجار فعلية: إيجار كل مكان، وأثر كل صفة (المساحة، الفرش، التشطيب، الأسانسير، الدور...).
   التشغيل: node tools/build-rent-model.js <propertyfinder.csv> [poi.json]      الناتج: web/rent-model.js
   المصدر: Kaggle waddahali/real-estate-listings (إعلانات Property Finder، مارس 2026، رخصة CC BY-NC-SA 4.0: غير تجاري).
   الناتج أرقام مجمّعة فقط. لا يُحفظ أي إعلان ولا اسم ولا هاتف. التشطيب والأسانسير والدور تُقرأ من نص الإعلان، وما لم يُذكر يُترك «غير مذكور».
   poi.json اختياري: مواقع المترو والمستشفيات والمولات والمدارس من OpenStreetMap، لقياس أثر القرب منها. */
'use strict';
const fs = require('fs'), path = require('path'), file = process.argv[2], poiFile = process.argv[3]; if (!file) { console.error('مسار ملف CSV مطلوب.'); process.exit(2); }
const MIN = 20;   // أقل عدد إعلانات ليكون للمكان رقم خاص به (اختيار تصميم)
// المكان: [town، district، مدينتنا، اسم المكان]. أول سطر مطابق يفوز
const MAP = [
  ['New Cairo City', 'The 5th Settlement', 'rnc', 'التجمع الخامس'], ['New Cairo City', 'North Investors Area', 'rnc', 'المستثمرين الشمالية'], ['New Cairo City', 'Al Rehab', 'rnc', 'الرحاب'], ['New Cairo City', 'El Katameya', 'rnc', 'القطامية'], ['New Cairo City', 'South Investors Area', 'rnc', 'المستثمرين الجنوبية'], ['New Cairo City', 'Hyde Park', 'rnc', 'Hyde Park'], ['New Cairo City', 'El Banafseg', 'rnc', 'البنفسج'], ['New Cairo City', 'Al Andalus District', 'rnc', 'الأندلس'], ['New Cairo City', 'El Yasmeen', 'rnc', 'الياسمين'], ['New Cairo City', 'Al Narges', 'rnc', 'النرجس'], ['New Cairo City', 'The 1st Settlement', 'rnc', 'التجمع الأول'], ['New Cairo City', 'Ganoob El Acadimia', 'rnc', 'جنوب الأكاديمية'], ['New Cairo City', 'El Lotus', 'rnc', 'اللوتس'], ['New Cairo City', '', 'rnc', ''],
  ['Madinaty', '', 'rmd', 'مدينتي'], ['Mostakbal City - Future City', '', 'mst', ''], ['New Capital City', '', 'rca', ''],
  ['Sheikh Zayed City', '12th District', 'rsz', 'الحي الثاني عشر'], ['Sheikh Zayed City', '6th District', 'rsz', 'الحي السادس'], ['Sheikh Zayed City', '4th District', 'rsz', 'الحي الرابع'], ['Sheikh Zayed City', '', 'rsz', ''],
  ['6 October City', 'Cairo Alexandria Desert Road', 'roc', 'طريق مصر إسكندرية الصحراوي'], ['6 October City', 'South Dahshur Link', 'roc', 'وصلة دهشور الجنوبية'], ['6 October City', 'Al Wahat Road', 'roc', 'طريق الواحات'], ['6 October City', 'Northern Expansions', 'roc', 'التوسعات الشمالية'], ['6 October City', 'Al Motamayez District', 'roc', 'الحي المتميز'], ['6 October City', '26th of July Corridor', 'roc', 'محور 26 يوليو'], ['6 October City', '', 'roc', ''],
  ['Hay El Maadi', 'Degla', 'rcr', 'دجلة'], ['Hay El Maadi', 'Sarayat Al Maadi', 'rcr', 'سرايات المعادي'], ['Hay El Maadi', 'Zahraa El Maadi', 'rcr', 'زهراء المعادي'], ['Hay El Maadi', '', 'rcr', 'المعادي'], ['Zamalek', '', 'rcr', 'الزمالك'], ['Mokattam', 'Uptown Cairo', 'rcr', 'أبتاون كايرو'], ['Mokattam', '', 'rcr', 'المقطم'], ['Nasr City', '', 'rcr', 'مدينة نصر'], ['Shorouk City', '', 'rcr', 'الشروق'], ['Heliopolis - Masr El Gedida', '', 'rcr', 'مصر الجديدة'], ['El Nozha', '', 'rcr', 'النزهة'], ['New Heliopolis', '', 'rcr', 'SODIC East'], ['Ring Road', '', 'rcr', 'تاج سلطان'],
  ['Dokki', '', 'rgz', 'الدقي'], ['Mohandessin', '', 'rgz', 'المهندسين'],
  ['Hay Sharq', 'Smouha', 'alx', 'سموحة'], ['Hay Sharq', '', 'alx', 'حي شرق'], ['Hay Wasat', '', 'alx', 'حي وسط']
];
const ZONE = { 'Zed Towers': 'Zed', 'Al  Rabwa': 'Al Rabwa' };   // اسم المجمّع كما هو في قوائمنا
const CLS = { Apartment: 'apt', Duplex: 'apt', Penthouse: 'apt', Roof: 'apt', Villa: 'house', iVilla: 'house', Townhouse: 'house', 'Twin House': 'house' };
function csv(t) { const R = []; let r = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); R.push(r); r = []; f = ''; } else if (c !== '\r') f += c; } const h = R.shift().map(x => x.replace(/^﻿/, '')); return R.map(x => Object.fromEntries(h.map((k, i) => [k, x[i] || '']))); }
const WORDS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'], AR = [null, /^ال[أا]ول/, /^(الثاني|التاني)/, /^(الثالث|التالت)/, /^الرابع/, /^الخامس/, /^السادس/, /^السابع/, /^(الثامن|التامن)/, /^التاسع/, /^العاشر/];
function floorOf(d) {
  if (/ground\s*floor|دور\s*[أا]رضي|الدور\s+ال[أا]رضي/i.test(d)) return 0;
  let m = d.match(/\b(\d{1,2})\s*(?:st|nd|rd|th)\s+floor/i) || d.match(/floor\s*(?:no\.?|number)?\s*[:#-]?\s*(\d{1,2})\b/i); if (m) return +m[1];
  m = d.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+floor/i); if (m) return WORDS.indexOf(m[1].toLowerCase());
  m = d.match(/الدور\s+(ال\S+)/); if (m) for (let i = 1; i <= 10; i++) if (AR[i].test(m[1])) return i;
  return null;
}
const med = a => quant(a, .5), quant = (a, p) => { a = a.slice().sort((x, y) => x - y); const i = (a.length - 1) * p, f = Math.floor(i); return a[f] + (a[Math.min(f + 1, a.length - 1)] - a[f]) * (i - f); };

/* ---------- قراءة الإعلانات وتنقيتها ---------- */
const seen = new Set(), st = { raw: 0, dup: 0, odd: 0, unmapped: 0, extreme: 0 }; let R = [];
for (const r of csv(fs.readFileSync(file, 'utf8'))) {
  if (r.category !== 'rent') continue; st.raw++;
  const price = +r.price_egp, area = +r.area_value, cls = CLS[r.property_type];
  if (r.price_period !== 'monthly' || !cls || !(price > 0) || !(area >= 30 && area <= 2000)) { st.odd++; continue; }
  const id = [r.location_full, cls, r.bedrooms, area, price].join('|'); if (seen.has(id)) { st.dup++; continue; } seen.add(id);
  const m = MAP.find(x => x[0] === r.town && (x[1] === r.district || !x[1])); if (!m) { st.unmapped++; continue; }
  const d = r.title + ' . ' + r.description, am = new Set(r.amenities.split('|').map(x => x.trim())), comp = /Compound/i.test(r.district + r.subdistrict) || ['مدينتي', 'أبتاون كايرو', 'SODIC East', 'تاج سلطان', 'Hyde Park'].includes(m[3]) ? 1 : 0;
  const raw = comp ? (/Compounds$/.test(r.subdistrict) ? r.location_full.split(',')[0] : /Compounds$/.test(r.district) ? r.subdistrict : '').replace(/\s+/g, ' ').trim() : '', name = raw && !/Compounds?$|Settlement|New Cairo City|District/i.test(raw) ? ZONE[raw] || raw : '';
  R.push({ city: m[2], place: m[3], compound: name, cls, price, area, fur: r.furnished, comp, lat: +r.lat, lng: +r.lon,
    ultra: +/ultra[\s-]*(super\s*)?(lux|modern|delux)|الترا|ألترا|high[\s-]*end|hotel\s*finish/i.test(d), fin: +/super\s*(lux|delux)|سوبر\s*لوكس|finish|تشطيب|\blux\b|لوكس/i.test(d),
    noElev: +/(\bno|without)\s*(an?\s*)?(elevator|lift)|بدون\s*[أا]سانسير|لا يوجد\s*[أا]سانسير/i.test(d), elev: +/elevator|\blift\b|[أا]سانسير|مصعد/i.test(d), floor: floorOf(d),
    first: +/first\s*(use|hand)|brand[\s-]*new|never\s*(been\s*)?(used|lived)|[أا]ول\s*سكن|لم\s*(تسكن|يسكن)/i.test(d), street: +/main\s*(street|road)|شارع\s*رئيسي/i.test(d),
    ac: +am.has('Central A/C'), kit: +am.has('Kitchen Appliances'), maid: +am.has('Maids Room'), gym: +am.has('Shared Gym'), garden: +am.has('Private Garden'), pool: +am.has('Private Pool'), water: +am.has('View of Water'), park: +am.has('Covered Parking') });
}
{ // السعر الشاذ جدًا: 3 أضعاف المدى الربيعي، كما في إعلانات البيع (IAAO 2013، الملحق B)
  const g = {}, lim = {}; R.forEach(r => { (g[r.city + r.cls] = g[r.city + r.cls] || []).push(Math.log(r.price / r.area)); });
  for (const k in g) { const a = quant(g[k], .25), b = quant(g[k], .75); lim[k] = [a - 3 * (b - a), b + 3 * (b - a)]; }
  const n = R.length; R = R.filter(r => { const L = lim[r.city + r.cls], x = Math.log(r.price / r.area); return x >= L[0] && x <= L[1]; }); st.extreme = n - R.length;
}
/* المجموعة التي ينتمي إليها الإعلان: المجمّع، ثم الحي، ثم المدينة */
const count = {}, bump = k => { count[k] = (count[k] || 0) + 1; }; R.forEach(r => { if (r.compound) bump([r.city, r.compound, r.cls].join('|')); bump([r.city, r.place, r.cls].join('|')); });
const keysOf = r => [r.compound, r.place].filter(Boolean).map(p => [r.city, p, r.cls].join('|')).filter(k => count[k] >= MIN).concat([r.city, '', r.cls].join('|'));
R.forEach(r => { r.key = keysOf(r)[0]; });

/* ---------- القرب من الخدمات (اختياري) ---------- */
const POI = poiFile ? JSON.parse(fs.readFileSync(poiFile, 'utf8')) : [];
const near = (r, k) => POI.some(p => p.k === k && Math.hypot((p.lat - r.lat) * 111.2, (p.lng - r.lng) * 96) < 1) ? 1 : 0;
if (POI.length) R.forEach(r => { r.metro = near(r, 'metro'); r.hosp = near(r, 'hospital'); r.mall = near(r, 'mall'); r.school = near(r, 'school'); });

/* ---------- انحدار خطي على لوغاريتم الإيجار، داخل كل مكان. الخطأ المعياري مجمّع حسب المكان ---------- */
function fit(R, F) {
  const K = F.length, X = R.map(r => F.map(f => f[1](r))), y = R.map(r => Math.log(r.price)), gi = {}, mx = {}, my = {}; R.forEach((r, i) => { (gi[r.key] = gi[r.key] || []).push(i); });
  for (const k in gi) { const L = gi[k]; mx[k] = F.map((_, j) => L.reduce((s, i) => s + X[i][j], 0) / L.length); my[k] = L.reduce((s, i) => s + y[i], 0) / L.length; }
  const Z = R.map((r, i) => X[i].map((v, j) => v - mx[r.key][j])), yy = R.map((r, i) => y[i] - my[r.key]), A = F.map((_, a) => F.map((_, b) => Z.reduce((s, z) => s + z[a] * z[b], a === b ? 1e-9 : 0))), c = F.map((_, a) => Z.reduce((s, z, i) => s + z[a] * yy[i], 0));
  const M = A.map((r, i) => r.concat(r.map((_, j) => +(i === j)))); for (let i = 0; i < K; i++) { const p = M[i][i]; for (let j = 0; j < 2 * K; j++) M[i][j] /= p; for (let k = 0; k < K; k++) if (k !== i) { const m = M[k][i]; for (let j = 0; j < 2 * K; j++) M[k][j] -= m * M[i][j]; } }
  const I = M.map(r => r.slice(K)), b = I.map(r => r.reduce((s, v, j) => s + v * c[j], 0)), e = Z.map((z, i) => yy[i] - z.reduce((s, v, j) => s + v * b[j], 0)), W = F.map(() => F.map(() => 0));
  Object.values(gi).forEach(L => { const u = F.map((_, j) => L.reduce((s, i) => s + Z[i][j] * e[i], 0)); for (let a = 0; a < K; a++) for (let d = 0; d < K; d++) W[a][d] += u[a] * u[d]; });
  const IW = I.map(r => F.map((_, j) => r.reduce((s, v, k) => s + v * W[k][j], 0))), se = IW.map((r, i) => Math.sqrt(r.reduce((s, v, k) => s + v * I[k][i], 0))), int = {}; for (const k in gi) int[k] = my[k] - mx[k].reduce((s, v, j) => s + v * b[j], 0);
  return { b, se, t: b.map((v, i) => v / se[i]), int, n: R.length };
}
/* كل صفة: [الاسم، القيمة]. الصفات المقروءة من النص لها عمود «مذكورة» منفصل، حتى تكون المقارنة بين من ذكرها فقط */
const FEAT = {
  apt: [['area', r => Math.log(r.area)], ['furnished', r => +(r.fur === 'YES')], ['partly', r => +(r.fur === 'PARTLY')], ['_fur', r => +(r.fur === '')], ['compound', r => r.comp],
    ['_fin', r => +(r.fin || r.ultra)], ['ultra', r => r.ultra], ['_elev', r => +(r.elev || r.noElev)], ['noElev', r => r.noElev], ['_floor', r => +(r.floor != null)], ['high', r => +(r.floor >= 3 && r.floor != null)], ['ground', r => +(r.floor === 0)],
    ['first', r => r.first], ['ac', r => r.ac], ['kit', r => r.kit], ['maid', r => r.maid], ['gym', r => r.gym], ['garden', r => r.garden], ['park', r => r.park], ['water', r => r.water], ['street', r => r.street]],
  house: [['area', r => Math.log(r.area)], ['furnished', r => +(r.fur === 'YES')], ['partly', r => +(r.fur === 'PARTLY')], ['_fur', r => +(r.fur === '')], ['compound', r => r.comp], ['_fin', r => +(r.fin || r.ultra)], ['ultra', r => r.ultra], ['first', r => r.first], ['ac', r => r.ac], ['kit', r => r.kit], ['maid', r => r.maid], ['garden', r => r.garden], ['pool', r => r.pool], ['water', r => r.water], ['street', r => r.street]]
};
if (POI.length) FEAT.apt.push(['metro', r => r.metro], ['hosp', r => r.hosp], ['mall', r => r.mall], ['school', r => r.school]);
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 5 === 0; }, out = {};
for (const cls of ['apt', 'house']) {
  const L = R.filter(r => r.cls === cls), F0 = FEAT[cls], m0 = fit(L, F0);
  // القرب من الخدمات لا يدخل: موقع الإعلان في الملف هو موقع المنطقة لا العقار (نحو 1,100 نقطة لنحو 20 ألف إعلان).
  // يدخل الحساب ما له أثر واضح فقط: |t| ≥ 2 و30 إعلانًا على الأقل. والباقي يُعرض «لا فرق واضح»
  const info = F0.map((f, i) => ({ k: f[0], n: L.filter(r => f[1](r)).length, pct: Math.exp(m0.b[i]) - 1, t: m0.t[i] })), NEAR = ['metro', 'hosp', 'mall', 'school'], keep = F0.filter((f, i) => !NEAR.includes(f[0]) && (f[0] === 'area' || f[0][0] === '_' || Math.abs(m0.t[i]) >= 2 && info[i].n >= 30));
  // الاختبار: خُمس الإعلانات لا يراه الحساب
  const te = L.filter(r => hash(r.key + r.area + r.price)), tr = L.filter(r => !hash(r.key + r.area + r.price)), mt = fit(tr, keep), err = [], res = [], uerr = [];
  for (const r of te) { if (mt.int[r.key] == null) continue; const p = Math.exp(mt.int[r.key] + keep.reduce((s, f, i) => s + f[1](r) * mt.b[i], 0)); err.push(Math.abs(p / r.price - 1)); res.push(Math.log(r.price / p)); if (r.fur === 'NO') uerr.push(Math.abs(p / r.price - 1)); }
  const m = fit(L, keep), coef = {}; keep.forEach((f, i) => { coef[f[0]] = +m.b[i].toFixed(4); });
  // رقم المدينة كلها: متوسط أماكنها مرجّحًا بعدد الإعلانات
  const places = {}; for (const k in m.int) { const [c, p] = k.split('|'), n = L.filter(r => r.key === k).length; if (p) (places[c] = places[c] || []).push([p, +m.int[k].toFixed(4), n, L.filter(r => r.key === k && r.fur === 'NO').length, +(L.filter(r => r.key === k && r.comp).length / n > .5)]); }
  const parents = {}; for (const [k, n] of Object.entries(count)) { const [c, p, cl] = k.split('|'); if (cl !== cls || !p || n < MIN || (places[c] || []).some(x => x[0] === p)) continue; const Q = L.filter(r => r.city === c && r.place === p); if (Q.length >= MIN) (parents[c] = parents[c] || []).push([p, +(Q.reduce((s, r) => s + m.int[r.key], 0) / Q.length).toFixed(4), Q.length, Q.filter(r => r.fur === 'NO').length, +(Q.filter(r => r.comp).length / Q.length > .5)]); }
  for (const c in parents) places[c] = (places[c] || []).concat(parents[c]);
  const city = {}; for (const c of new Set(L.map(r => r.city))) { const Q = L.filter(r => r.city === c); if (Q.length >= MIN) city[c] = [+(Q.reduce((s, r) => s + m.int[r.key], 0) / Q.length).toFixed(4), Q.length]; }
  // متوسط المكان داخل الكمبوند وخارجه، لمن لا يحدد اسم الكمبوند: [الثابت، العدد]
  const split = Q => [1, 0].map(k => { const X = Q.filter(r => r.comp === k); return X.length >= MIN ? [+(X.reduce((s, r) => s + m.int[r.key], 0) / X.length).toFixed(4), X.length] : 0; });
  for (const c in places) for (const p of places[c]) if (L.some(r => r.city === c && r.place === p[0])) p.push(split(L.filter(r => r.city === c && r.place === p[0])));
  for (const c in city) city[c].push(split(L.filter(r => r.city === c)));
  for (const c in places) places[c].sort((a, b) => b[2] - a[2]);
  out[cls] = { n: L.length, unf: L.filter(r => r.fur === 'NO').length, coef, city, places, areas: [Math.round(quant(L.map(r => r.area), .02)), Math.round(quant(L.map(r => r.area), .98))], lo: +quant(res, .25).toFixed(4), hi: +quant(res, .75).toFixed(4), test: { n: err.length, med: +med(err).toFixed(3), unfN: uerr.length, unf: +med(uerr).toFixed(3) }, info: info.filter(x => x.k !== 'area' && x.k[0] !== '_').map(x => ({ k: x.k, n: x.n, pct: +x.pct.toFixed(3), on: keep.some(f => f[0] === x.k) })), stated: cls === 'apt' ? { elev: L.filter(r => r.elev && !r.noElev).length, full: L.filter(r => r.fin && !r.ultra).length, low: L.filter(r => r.floor === 1 || r.floor === 2).length } : { full: L.filter(r => r.fin && !r.ultra).length } };
  console.log(cls, 'n', L.length, 'test', out[cls].test, 'places', Object.values(places).reduce((s, x) => s + x.length, 0)); info.forEach(x => console.log('  ', x.k.padEnd(10), 'n=' + x.n, (x.pct * 100).toFixed(1) + '%', 't=' + x.t.toFixed(1), keep.some(f => f[0] === x.k) ? '✓' : ''));
}
// فحص خاص: أسانسير × دور مرتفع، بين من ذكر الاثنين
{ const L = R.filter(r => r.cls === 'apt' && r.floor != null && (r.elev || r.noElev)), F = [['area', r => Math.log(r.area)], ['fy', r => +(r.fur === 'YES')], ['fp', r => +(r.fur === 'PARTLY')], ['c', r => r.comp], ['high+elev', r => +(r.floor >= 3 && !r.noElev)], ['low,noElev', r => +(r.floor < 3 && r.noElev)], ['high,noElev', r => +(r.floor >= 3 && r.noElev)]], m = fit(L, F); console.log('elev×floor', L.length, F.map((f, i) => f[0] + ' n=' + L.filter(r => f[1](r)).length + ' ' + ((Math.exp(m.b[i]) - 1) * 100).toFixed(1) + '% t=' + m.t[i].toFixed(1)).join(' | '));
  const i1 = 5, i2 = 6; out.apt.noElevBy = { low: { n: L.filter(F[i1][1]).length, pct: +(Math.exp(m.b[i1]) - 1).toFixed(3), t: +m.t[i1].toFixed(1) }, high: { n: L.filter(F[i2][1]).length, pct: +(Math.exp(m.b[i2]) - 1).toFixed(3), t: +m.t[i2].toFixed(1) } }; }
const data = { src: 'إعلانات إيجار من Property Finder، مجموعة waddahali على Kaggle', url: 'https://www.kaggle.com/datasets/waddahali/real-estate-listings', month: '2026-03', license: 'CC BY-NC-SA 4.0', poi: POI.length ? { src: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' } : null, min: MIN, st: Object.assign(st, { used: R.length }), apt: out.apt, house: out.house };
fs.writeFileSync(path.join(__dirname, '..', 'web', 'rent-model.js'), '/* ناتج tools/build-rent-model.js — إيجار كل مكان وأثر كل صفة، محسوبة من إعلانات إيجار. أرقام مجمّعة بلا أي إعلان. places: [المكان، الثابت، عدد الإعلانات، منها غير مفروش، كمبوند، [داخل كمبوند، خارجه]]. الرخصة CC BY-NC-SA 4.0 (غير تجاري). */\n(function (r, d) { if (typeof module === "object" && module.exports) module.exports = d; else r.MuqayyimRentModel = d; })(typeof self !== "undefined" ? self : this, ' + JSON.stringify(data) + ');\n');
console.log(st, 'used', R.length);
