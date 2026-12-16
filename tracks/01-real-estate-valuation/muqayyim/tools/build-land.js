// يبني web/land-data.js من قوائم الطرح الرسمية المحفوظة في data-src/land (سطر لكل قطعة كما نُشر). التشغيل: node tools/build-land.js
// لا رقم هنا من عندنا: كل سعر من إعلان منشور، ويتوقف البناء لو اختلف العدد أو الإجمالي عمّا ذكره الإعلان نفسه.
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../data-src/land');
const cities = JSON.parse(fs.readFileSync(path.join(dir, 'cities.json'), 'utf8'));
const OFFERS = [
  { id: 'n08', file: 'nuca-2026-08.txt', date: '2026-08-10', ar: 'طرح هيئة المجتمعات العمرانية، أغسطس 2026', via: 'أصول مصر', url: 'https://www.osoulmisrmagazine.com/445140', sale: 97, usu: 2, total: 15.23e9 },
  { id: 'n10', file: 'nuca-2026-10.txt', date: '2026-10-07', ar: 'طرح هيئة المجتمعات العمرانية، أكتوبر 2026', via: 'أصول مصر', url: 'https://www.osoulmisrmagazine.com/449662', sale: 81, usu: 1, total: 5.59e9 },
  { id: 'n11', file: 'nuca-2026-11.txt', date: '2026-11-08', ar: 'طرح هيئة المجتمعات العمرانية، نوفمبر 2026', via: 'أصول مصر', url: 'https://www.osoulmisrmagazine.com/452115', sale: 74, usu: 1, total: 5.01e9 }
];
const norm = s => s.replace(/[أإآ]/g, 'ا').replace(/ى(?=\s|$)/g, 'ي').replace(/\s+/g, ' ').trim(), key = {};
for (const c of cities) for (const n of [c.ar].concat(c.alt || [])) key[norm(n)] = c.id;
const num = s => { const m = /([\d.]+)\s*(الف|الاف)?/.exec(s); return +m[1] * (m[2] ? 1000 : 1); };
// الاستخدام من نص الإعلان نفسه. الترتيب مهم: «تجاري سكني» تجاري، و«بلوك سكني» سكني
function useOf(t) {
  const h = t.split('،')[0];
  if (/^(ارض )?(لاقامة )?(ل?مشروع )?عمراني/.test(h)) return 5;
  if (/مخازن(?! ومعارض)|لوجيستي/.test(h)) return 3;
  if (/مدرسة|حضانة|طبي|ناد |مخبز|مناسبات|اجتماعي[ة]?(?= ب)|ملاعب/.test(h) && !/تجار/.test(h.split(/ ب/)[0])) return 4;
  if (/بلوك(ات)? سكني/.test(h)) return 0;
  return 1;
}
const rows = [], usu = [];
for (const o of OFFERS) {
  let city = null, n = 0, u = 0, total = 0;
  for (const raw of fs.readFileSync(path.join(dir, o.file), 'utf8').split('\n')) {
    const line = norm(raw.replace(/^\s*-\s*/, '')); if (!line) continue;
    const h = /^[^:]{3,25}: (?:مدينة )?(.+?)\s*[–-]/.exec(line);
    if (h) { city = key[norm(h[1])]; if (!city) throw new Error('مدينة غير معروفة: ' + h[1]); continue; }
    if (/حق (ال)?انتفاع/.test(line)) {
      const a = +/(\d+) (?:متر|مترا|امتار)/.exec(line)[1], y = /(?:مقابل|يبلغ) (?:انتفاع يبلغ )?([\d.]+)( مليون)? جني/.exec(line); u++;
      usu.push({ o: o.id, c: city, a, y: +y[1] * (y[2] ? 1e6 : 1), t: line }); continue;
    }
    const pm = /وسعر ([\d.]+(?: الف)?) جني/.exec(line); if (!pm) throw new Error('سطر بلا سعر: ' + line);
    const price = num(pm[1]), as = line.slice(0, pm.index), areas = [];
    const two = /^قطعتان/.test(line);
    for (const m of as.matchAll(/(\d+)( الف| الاف)? (?:متر|مترا|امتار)(?! بالم)/g)) if (+m[1] >= 400 || m[2]) areas.push(+m[1] * (m[2] ? 1000 : 1));
    if (two && areas.length === 1) areas.push(areas[0]);
    if (areas.length !== (two ? 2 : 1)) throw new Error('مساحة غير واضحة: ' + line + ' ' + areas);
    const d = raw.replace(/^\s*-\s*/, '').trim().replace(/،? ?(بمساحة|مساحة كل).*$/, '').replace(/^(أرض|ارض|قطعتان) /, '').replace(/^ل[إا]قامة /, '').replace(/^للنشاط/, 'النشاط').replace(/^[لب](?=نشاط|مشروع|محطة)/, '').replace(/ [–-] /g, '، ').replace(/(^| |و|ب|ال)اداري/g, '$1إداري').replace(/اكتوبر/g, 'أكتوبر').replace(/الاول/g, 'الأول').replace(/الاسكان/g, 'الإسكان').replace(/(^| )(ب?)اراضي/g, '$1$2أراضي').replace(/الاخضر/g, 'الأخضر').replace(/الاكاديمية/g, 'الأكاديمية').replace(/الاقليمية/g, 'الإقليمية').replace(/باعلى/g, 'بأعلى').trim();
    for (const a of areas) { n++; total += a * price; rows.push({ o: [o.id], c: city, u: useOf(as), a, p: price, t: d }); }
  }
  const ok = n === o.sale && u === o.usu && Math.abs(total / o.total - 1) < .005;
  console.log(`${o.ar}: ${n} قطعة بيع (المعلن ${o.sale})، ${u} انتفاع (المعلن ${o.usu})، الإجمالي ${(total / 1e9).toFixed(3)} مليار (المعلن ${(o.total / 1e9).toFixed(2)})${ok ? ' ✓' : ' ✗'}`);
  if (!ok) process.exitCode = 1;
}
// القطعة نفسها قد تُطرح أكثر من مرة: المدينة والاستخدام والمساحة والسعر نفسها في طرحين. تُحسب مرة واحدة بتاريخ آخر طرح
const out = []; for (const r of rows) { const prev = out.find(x => x.c === r.c && x.u === r.u && x.a === r.a && x.p === r.p && x.o[0] !== r.o[0] && !x.o.includes(r.o[0])); if (prev) prev.o.push(r.o[0]); else out.push(r); }
const extra = JSON.parse(fs.readFileSync(path.join(dir, 'other.json'), 'utf8'));
const data = { offers: OFFERS.map(({ id, date, ar, via, url, sale }) => ({ id, date, ar, via, url, n: sale })).concat(extra.sources), cities: cities.map(({ alt, ...c }) => c), plots: out.concat(extra.plots), usufruct: usu.concat(extra.usufruct), industrial: extra.industrial };
fs.writeFileSync(path.join(__dirname, '../web/land-data.js'), '/* أسعار أراضٍ رسمية منشورة. يُبنى بـ tools/build-land.js */\n(function (r) { var D = ' + JSON.stringify(data) + '; if (typeof module === "object" && module.exports) module.exports = D; else r.MuqayyimLand = D; })(typeof self !== "undefined" ? self : this);\n');
const cnt = {}; data.plots.forEach(p => cnt[p.u] = (cnt[p.u] || 0) + 1); console.log('قطع بلا تكرار:', out.length, '+ مصادر أخرى', extra.plots.length, '| حسب الاستخدام', cnt, '| تكرار', rows.length - out.length);
