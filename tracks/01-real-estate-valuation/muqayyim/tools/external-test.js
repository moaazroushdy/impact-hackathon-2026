// اختبار خارجي للنموذج السكني على مجموعة بيانات مستقلة لم تدخل التدريب.
// التشغيل: node tools/external-test.js <egypt_real_estate_listings.csv>
// المصدر: kaggle.com/datasets/hassankhaled21/egyptian-real-estate-listings (CC BY-SA 4.0)، إعلانات PropertyFinder في أغسطس 2025.
// شروط المنصة تمنع بناء قاعدة بيانات من محتواها، لذلك لا نحفظ أي صف: الناتج أرقام مجمّعة فقط في web/external-test.js.
const fs = require('fs'), path = require('path');
const E = require('../web/engine.js').createEngine(), RL = E.real;
const file = process.argv[2]; if (!file) { console.error('مسار ملف CSV مطلوب.'); process.exit(2); }
function csv(t) { const R = []; let r = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); R.push(r); r = []; f = ''; } else f += c; } if (f || r.length) { r.push(f); R.push(r); } const h = R.shift(); return R.map(x => Object.fromEntries(h.map((k, i) => [k, x[i] == null ? '' : x[i]]))); }
const SUB = { Apartment: 0, Duplex: 1, Penthouse: 1, Townhouse: 2, 'Twin House': 2, Villa: 3, iVilla: 3, Chalet: 4 };
const cityOf = p => { const g = p[p.length - 1], c = p[p.length - 2] || ''; const R = [[/^(North Coast|Matrouh)$/, g, 'nco'], [/Red Sea/, g, 'rds'], [/Sokhna/, c, 'skh'], [/^Alexandria$/, g, 'alx'], [/New Cairo/, c, 'rnc'], [/6 October/, c, 'roc'], [/Sheikh Zayed/, c, 'rsz'], [/Mostakbal/, c, 'mst'], [/Madinaty/, c, 'rmd'], [/New Capital/, c, 'rca'], [/Maadi|Heliopolis - |Nasr City|El Nozha|Mokattam|Zamalek|Masr El Kadima/, c, 'rcr']]; const m = R.find(x => x[0].test(x[1])); return m ? m[2] : null; };
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^(el|al)/, ''), Z = {};
RL.zones.forEach(z => { Z[norm(z.name)] = z.id; });
for (const [a, re] of [['Al Gouna', /Gouna/], ['Ras Al Hekma', /Hekma/], ['Hay El Maadi', /^Maadi$/]]) { const z = RL.zones.find(x => re.test(x.name)); if (z) Z[norm(a)] = z.id; }
// إعلان نقدي واضح فقط: طريقة السداد «نقدًا» بلا مقدم ولا ذكر لتقسيط في الوصف
const INST = /install|down\s*payment|\bdp\b|\d\s*%|years|تقسيط|قسط|مقدم|سنوات|سنين|اقساط/i;
const drop = { noPrice: 0, type: 0, notCash: 0, size: 0, outlier: 0, city: 0, dup: 0, refused: 0 }, seen = new Set(), res = [], raw = csv(fs.readFileSync(file, 'utf8'));
const cm = {}, cityMed = id => cm[id] = cm[id] || (a => (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2)(RL.rows.filter(r => r.districtId === id).map(r => r.ppu).sort((x, y) => x - y));
for (const r of raw) {
  const price = +r.price.replace(/,/g, ''); if (!price) { drop.noPrice++; continue; }
  if (!(r.type in SUB)) { drop.type++; continue; }
  if (r.payment_method !== 'Cash' || r.down_payment || INST.test(r.description)) { drop.notCash++; continue; }
  const area = +((r.size.match(/([\d,]+)\s*sqm/) || [])[1] || '').replace(/,/g, ''), u = SUB[r.type];
  if (!area || area < 30 || area > 3000 || (u === 0 && area > 450) || (u === 4 && area > 350)) { drop.size++; continue; }
  if (price / area < 8000 || price / area > 400000) { drop.outlier++; continue; }
  const parts = r.location.split(',').map(s => s.trim()), c = cityOf(parts); if (!c) { drop.city++; continue; }
  const k = [c, u, area, price].join('|'); if (seen.has(k)) { drop.dup++; continue; } seen.add(k);
  const zone = parts.map(x => Z[norm(x)]).find(id => id && E.P[id].byCity[c]) || null, bed = parseInt(r.bedrooms, 10), bath = parseInt(r.bathrooms, 10);
  const v = E.scoreKnown([{ input: { type: 'residential', districtId: c, pocketId: zone, units: area, f: { usage: u, bed: /studio/.test(r.bedrooms) ? 0 : isNaN(bed) ? null : bed, bath: isNaN(bath) ? null : bath, finish: -1, completion: 0, comp: parts.length >= 4 ? 1 : 0 } }, value: price, basis: 'ask', skipSrc: 'Kaggle' }]).items[0];
  if (!v.ok) { drop.refused++; continue; }
  const w = E.valuate(v.input, { noCalib: true }).market.methods, rel = p => p * area / price - 1;
  res.push({ c, u, city: rel(cityMed(c)), hed: rel(w.find(m => m.key === 'hedonic').ppu), comp: rel(w.find(m => m.key === 'comps').ppu), err: v.err, inside: v.inside, letter: v.letter });
}
const medA = k => R3(med(res.map(x => Math.abs(x[k])))), med = a => { a = a.slice().sort((x, y) => x - y); const n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; }, R3 = x => Math.round(x * 1000) / 1000;
const sum = a => { const e = a.map(x => Math.abs(x.err)); return { n: a.length, mdape: R3(med(e)), bias: R3(med(a.map(x => x.err))), within20: R3(e.filter(x => x <= .2).length / a.length), coverage: R3(a.filter(x => x.inside).length / a.length) }; };
const by = (f, keys) => keys.map(k => { const a = res.filter(x => f(x) === k); return a.length >= 30 ? Object.assign({ id: k }, sum(a)) : null; }).filter(Boolean);
const out = { source: 'Egyptian Real Estate Listings', host: 'Kaggle', url: 'https://www.kaggle.com/datasets/hassankhaled21/egyptian-real-estate-listings', license: 'CC BY-SA 4.0', collected: '2025-08', raw: raw.length, drop, all: sum(res), base: { city: medA('city'), comps: medA('comp'), model: medA('hed'), both: medA('err') }, byCity: by(x => x.c, RL.cities.map(c => c.id)).sort((a, b) => a.mdape - b.mdape), byLetter: by(x => x.letter, ['A', 'B', 'C', 'D']) };
fs.writeFileSync(path.join(__dirname, '..', 'web', 'external-test.js'), '/* ناتج tools/external-test.js — أرقام مجمّعة فقط، بلا أي إعلان. */\n(function (r, d) { if (typeof module === "object" && module.exports) module.exports = d; else r.MuqayyimExternal = d; })(typeof self !== "undefined" ? self : this, ' + JSON.stringify(out) + ');\n');
console.log(JSON.stringify(out, null, 1));
