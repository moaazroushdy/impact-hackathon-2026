// اختبار سريع للمحرك: الطبقة الفعلية (سكني) وطبقة المحاكاة (باقي الأنواع)، ويطبع الدقة على العينة المعزولة
const assert = require('assert');
const { createEngine, pvRatio, cashEq } = require('../web/engine.js');
const t0 = Date.now();
const e = createEngine();
const rs = e.real.stats;
console.log('build ms', Date.now() - t0);
console.log('real  ', JSON.stringify({ raw: rs.raw, project: rs.project, nonRes: rs.nonRes, incomplete: rs.incomplete, wrongCity: rs.wrongCity, extreme: rs.extreme, outlier: rs.outlier, dup: rs.dup, instNoTerms: rs.instNoTerms, clean: rs.clean, installments: rs.installments, train: rs.train, test: rs.test, cities: rs.cities, zones: rs.zones }));
console.log('sim   ', JSON.stringify({ raw: e.stats.raw, dup: e.stats.duplicates, out: e.stats.outliers, clean: e.stats.clean, train: e.stats.train, test: e.stats.test }));
assert.strictEqual(rs.raw, 1000);
assert.strictEqual(rs.raw - rs.project - rs.nonRes - rs.incomplete - rs.wrongCity - rs.outlier - rs.dup - rs.instNoTerms - rs.extreme, rs.clean, 'كل استبعاد يجب أن يكون معدودًا');
assert.ok(!e.models['residential:sale'], 'لا نموذج محاكاة للسكني');
// لا حقول تعريفية في ملف البيانات الفعلية
assert.ok(!/agencyName|https?:\/\/(www\.)?(nawy|propertyfinder|dubizzle|aqarmap)/i.test(require('fs').readFileSync(require('path').join(__dirname, '../web/data-real.js'), 'utf8')), 'ملف البيانات لا يحمل روابط الإعلانات ولا أسماء الوسطاء');

/* --- السكني على بيانات فعلية --- */
const z5 = e.real.zones.find(z => z.name === 'The 5th Settlement');
const v = e.valuate({ type: 'residential', districtId: 'rnc', pocketId: z5.id, units: 150, f: { usage: 0, bed: 3, bath: 2, finish: 2, completion: 1, comp: 0 } });
assert.ok(v.ok && v.evidence === 'real');
assert.ok(v.market.low < v.market.value && v.market.value < v.market.high);
const rr = v.rent, prod = r => r.steps.reduce((a, x) => a * (1 + x.pct), r.base);
assert.ok(rr.ok && rr.model && rr.n >= 20 && Math.abs(prod(rr) - rr.monthly) < 1e-6 && rr.low / 12 < rr.monthly && rr.high / 12 > rr.monthly && rr.sources.every(x => x.url && x.date) && rr.steps.every(x => x.n > 0), 'الإيجار = إيجار المكان × أثر كل صفة، وكل خطوة لها عدد إعلاناتها');
assert.ok(rr.monthly > 15000 && rr.monthly < 35000, 'شقة 150 م² خارج الكمبوند في التجمع: إيجار في حدود المنشور');
const VR = (rent, f, c, z) => e.valuate({ type: 'residential', districtId: c || 'rnc', pocketId: z === undefined ? z5.id : z, units: 150, f: Object.assign({ usage: 0, bed: 3, bath: 2, finish: 2, completion: 1, comp: 0 }, f), rent }).rent;
assert.ok(VR({}, { comp: 1 }).monthly > rr.monthly * 1.2, 'داخل الكمبوند أعلى'); assert.ok(VR({}, { finish: 3 }).monthly > rr.monthly, 'التشطيب الفاخر يزيد'); assert.ok(VR({ fur: 'yes' }).monthly > rr.monthly * 1.3, 'المفروش أعلى');
assert.ok(VR({ elev: 'no', floor: 5 }).monthly < rr.monthly * .9 && VR({ elev: 'yes', floor: 5 }).monthly === rr.monthly && VR({ elev: 'no', floor: 1 }).monthly === rr.monthly && VR({ elev: 'no', floor: 1 }).notes.length, 'بلا أسانسير يخفض في الدور المرتفع فقط');
assert.ok(VR({}, { finish: 0 }).notes.some(x => /بعد التشطيب/.test(x)) && VR({ place: 'Mivida' }).where === 'Mivida', 'غير المشطب: إيجاره بعد التشطيب. والمكان الأدق يُستخدم');
assert.ok(!VR({}, {}, 'nco', null).ok && VR({}, {}, 'nco', null).reason, 'لا إيجارات للمدينة: لا رقم');
{ const R0 = e.RENTM; assert.ok(R0.apt.test.med < .25 && R0.house.test.med < .25 && R0.apt.n > 5000 && !/phone|whatsapp|agent|description/i.test(JSON.stringify(R0)), 'نموذج الإيجار مختبر، وبلا بيانات شخصية'); const fs0 = e.rentFactors(false); assert.ok(fs0.every(x => x.ar && x.n >= 0) && fs0.some(x => !x.used) && !fs0.find(x => x.key === 'metro').used); }
assert.ok(!e.rentEstimate({ cityId: 'rcr', area: 100 }).ok && !e.rentEstimate({ cityId: 'rcr', place: 'عين شمس', area: 100 }).ok && e.rentEstimate({ cityId: 'rcr', place: 'الزمالك', area: 100 }).monthly > e.rentEstimate({ cityId: 'rcr', place: 'مدينة نصر', area: 100 }).monthly * 2, 'الأحياء داخل القاهرة لا تأخذ رقمًا واحدًا');
{ const U = e.rentList().filter(r => !r.furnished), q = U.map(r => e.rentEstimate({ cityId: r.cityId, place: r.place, house: ['town', 'villa'].includes(r.cls), area: r.units, comp: r.comp ? 1 : 0 }).monthly / r.monthly).sort((a, b) => a - b), m = q[q.length >> 1]; assert.ok(m > .8 && m < 1.25, 'النموذج غير منحاز على إيجارات منشورة لم يرها: ' + m); }
/* أسعار قديمة وحديثة */
{ const x = createEngine(), O = x.oldMarket(v); assert.ok(O.length >= 2 && O.every(p => p.month < '2026-11' && p.url && p.n >= 8 && Math.abs(p.value - p.med * 150) < 1e-6), 'أسعار سابقة للمكان والنوع'); assert.ok(x.priceSeries('rnc', 'apt').some(s => s.src === 'Property Finder' && s.points.length === 2 && s.change != null), 'تغيّر السعر بين شهرين من المنصة نفسها');
  const A = k => x.refAt(k), set = (k, value, date, o) => x.setRef(k, Object.assign({ value, date, source: 'مستند اختبار', enteredBy: 'مدخل اختبار', basis: 'مزاد علني', confirm: true }, o)), v0 = A('land:rnc').value, r1 = set('land:rnc', 30000, '2026-12-01');
  assert.ok(r1.ok && r1.archived === '2026-09' && A('land:rnc').value === 30000 && A('land:rnc@2026-09').value === v0 && !x.refRows().some(r => r.old), 'السعر الأحدث لا يمحو السابق'); const r2 = set('land:rnc', 18000, '2025-11-05'); assert.ok(r2.old && A('land:rnc').value === 30000 && A('land:rnc@2025-11').value === 18000 && A('land:rnc@2025-11').status === 'review', 'تاريخ أقدم يُحفظ سعرًا سابقًا ولا يغيّر الحالي');
  assert.ok(!x.approveRef('land:rnc@2025-11', { by: 'مدخل اختبار', values: ['18000'] }).ok && x.approveRef('land:rnc@2025-11', { by: 'مراجع آخر', values: ['18000'] }).ok, 'السعر السابق يُعتمد بالقاعدة نفسها'); assert.ok(!set('land:rnc@2025-11', 18000, '2026-12-02').ok, 'السعر السابق لا يأخذ تاريخًا أحدث من الحالي');
  ['far:rnc', 'fees'].forEach(k => assert.ok(set(k, 2, '2026-01-01').ok)); const now = x.reference(v, { year: '2006', cond: 'average' }), o = x.reference(v, { year: '2006', cond: 'average', at: '2026-03' }), o2 = x.reference(v, { year: '2006', cond: 'average', at: '2025-08' }); assert.ok(now.ok && o.ok && o.value < now.value && o.land === 18000 && o.build === 8250 && !o2.ok && o2.need.some(n => n.key === 'build:2'), 'القيمة المرجعية بأسعار شهر سابق، وغير متاحة لو لا سعر قبله'); x.resetRef('land:rnc'); assert.ok(A('land:rnc').value === v0 && !x.refRows(true).some(r => r.key === 'land:rnc@2026-09')); }
/* مواد البناء */
{ const x = createEngine(), M = x.matMonths(); assert.ok(M[0].month === '2026-08' && M[0].p.steel === 41340 && M[1].p.steel === 39350 && M[1].calc.sand); const b = x.readBulletin('سجل طن حديد التسليح ٤١ ألفا و340 جنيها، والأسمنت البورتلاندي 216.71 جنيه، والأسمنت الأبيض 239.88 جنيه'); assert.ok(b.steel === 41340 && b.cement === 216.71 && b.cementw === 239.88 && !b.sand, 'قراءة نص النشرة');
  assert.ok(!x.addMaterials({ month: '2026-11', prices: { steel: 4200 }, source: 'نشرة', by: 'مدخل' }).ok && !x.buildProposal(2).ok); x.setRef('build:2', { value: 9000, date: '2025-09-01', source: 'مستند اختبار', enteredBy: 'مدخل اختبار', confirm: true }); assert.strictEqual(x.refAt('build:2').value, 11500); 
  x.setRef('build:1', { value: 9000, date: '2025-09-01', source: 'مستند اختبار', enteredBy: 'مدخل اختبار', confirm: true }); assert.ok(x.buildProposal(1).needQty, 'بلا كميات من مقايسة لا يُقترح رقم'); x.setRef('qty:steel', { value: .05, date: '2026-01-01', source: 'مقايسة اختبار', enteredBy: 'مدخل اختبار' }); const p = x.buildProposal(1); assert.ok(p.ok && p.neu === Math.round(9000 + .05 * (41340 - 39350)), 'التكلفة الجديدة = الحالية + الكمية × فرق السعر'); const s = x.sendProposal(1, 'مدخل اختبار'); assert.ok(s.ok && s.row.status === 'review' && s.archived === '2025-09');
  assert.ok(x.updates().length === 6 && x.updates().every(u => /^\d{4}-\d\d-\d\d$/.test(u.date))); const h = (m, p, b) => x.handle(m, p, {}, b); assert.ok(h('GET', '/api/v1/building-materials').json.months.length === 2 && h('POST', '/api/v1/building-materials', { month: '2026-11', entity: 'جهة اختبار', source: 'نشرة', prices: { steel: 42000 } }).status === 201 && h('GET', '/api/v1/building-materials').json.months.length === 3); const re = h('POST', '/api/v1/rent-estimates', { cityId: 'rnc', place: 'Mivida', area: 150, elevator: false, floor: 4 }); assert.ok(re.status === 200 && re.json.adjustments.length === 2 && h('POST', '/api/v1/rent-estimates', { cityId: 'nco', area: 90 }).status === 422); }
const mid = a => { a = a.slice().sort((x, y) => x - y); return (a[3] + a[4]) / 2; };
const mAi = v.market.methods.find(m => m.key === 'hedonic'), mC = v.market.methods.find(m => m.key === 'comps');
assert.ok(mAi.weight === .5 && mC.weight === .5 && mAi.trained === rs.clean && Math.abs(mC.ppu - mid(v.comparables.map(c => c.adjPpu))) < 2 && Math.abs(v.market.value / v.units - (mAi.ppu + mC.ppu) / 2) < 1e-6, 'القيمة السوقية = متوسط توقّع النموذج ووسيط الأسعار المعدّلة المعروضة، فتُراجَع باليد');
const MT = require('../web/method-test.js'); assert.ok(MT.both.mdape < MT.comps.mdape && MT.comps.mdape < MT.city.mdape, 'النموذج يقلل الخطأ عن الطرق الأبسط');
assert.strictEqual(v.comparables.length, 8);
const near = (a, b) => Math.abs(a - b) < 1;
assert.ok(v.comparables.every(c => c.ref && c.source && near(c.cash / c.units, c.ppu) && (c.pay ? near(c.cash, c.ask * pvRatio(c.pay.down, c.pay.years, .205)) : near(c.cash, c.ask))), 'كل عقار مشابه إعلان حقيقي: الكاش بسعره، والتقسيط بقيمته الكاش بمعدل البنك المركزي');
assert.ok(v.comparables.some(c => c.pay) && v.cashRate.value === 20.5 && v.cashRate.source !== '' && v.cashRate.url && v.cashRate.date);
const ri = e.real.rows.filter(r => r.pay);
assert.ok(ri.length === rs.installments && rs.cash + rs.installments === rs.clean && ri.every(r => r.pay.down != null && r.pay.years > 0 && !r.test && r.ppu < r.ask / r.units), 'التقسيط يدخل بعد تحويله، ولا يُختبر عليه');
// مقدم 20% والباقي سنة على 4 أقساط بمعدل 10%، محسوبة باليد: 0.2 + 0.8 × 0.94177
assert.ok(Math.abs(pvRatio(.2, 1, .1) - (.2 + .8 * (1.1 ** -.25 + 1.1 ** -.5 + 1.1 ** -.75 + 1.1 ** -1) / 4)) < 1e-12 && cashEq(100, null) === 100 && cashEq(100, { down: null, years: 5 }) === null, 'معادلة التحويل');
// تغيير المعدل يعيد حساب الأسعار، ومسحه يرجعها
const v5 = { type: 'residential', districtId: 'rnc', pocketId: z5.id, units: 150, f: v.subject.f }, ask0 = v.market.value;
assert.ok(!e.setRef('rate', { value: 5 }).ok && e.setRef('rate', { value: 5, source: 'مستند اختبار', date: '2026-01-01', enteredBy: 'سلمى', confirm: true }).ok && e.valuate(v5).cashRate.value === 5 && ri.every(r => Math.abs(r.ppu * r.units - cashEq(r.ask, r.pay, .05)) < 1));
e.resetRef('rate'); assert.ok(Math.abs(e.valuate(v5).market.value - ask0) < 1, 'المسح يرجع المعدل الأصلي');
assert.ok('ABCD'.includes(v.confidence.letter) && v.anchors.items.length >= 3 && v.dataset.license === 'CC-BY-4.0');
console.log('5th Settlement apt 150m:', Math.round(v.market.value), 'ppu', Math.round(v.market.ppu), 'range', Math.round(v.market.low), Math.round(v.market.high), 'rent/mo', Math.round(v.rent.monthly), 'conf', v.confidence.score, v.confidence.letter, 'tier', v.tier);
console.log(' factors', v.factors.map(f => `${f.label}:${(f.pct * 100).toFixed(1)}%`).join(' | '));
const noZone = e.valuate({ type: 'residential', districtId: 'rnc', units: 150, f: { usage: 0, bed: 3, bath: 2, finish: 2, completion: 1, comp: 1 } });
assert.ok(noZone.ok && noZone.tier === 2 && noZone.confidence.score < v.confidence.score, 'بلا منطقة فرعية تنخفض الموثوقية');
const giza = e.valuate({ type: 'residential', districtId: 'rgz', units: 120, f: { usage: 0 } });
assert.strictEqual(giza.code, 'insufficient'); console.log('residential in Giza ->', giza.code, giza.reasons[0]);
assert.strictEqual(e.valuate({ type: 'residential', districtId: 'rnc', units: 5 }).code, 'invalid');
assert.strictEqual(e.valuate({ type: 'residential', districtId: 'nc', units: 100 }).code, 'invalid', 'منطقة محاكاة لا تُقبل للسكني');
assert.strictEqual(e.valuate({ type: 'commercial', districtId: 'rnc', units: 100 }).code, 'invalid', 'مدينة فعلية لا تُقبل لنوع محاكاة');

/* --- الأنواع الثلاثة على المحاكاة --- */
for (const [name, inp] of Object.entries({
  shop: { type: 'commercial', districtId: 'dt', units: 60, f: { usage: 0, floor: 0, finish: 1, front: 1, age: 20 } },
  office: { type: 'commercial', districtId: 'nc', units: 90, f: { usage: 1, floor: 3, finish: 1, front: 0, age: 6 } },
  factory: { type: 'industrial', districtId: 'tr', units: 3000, f: { usage: 0, built: 1600, age: 8, power: 1 } },
  hotel: { type: 'hotel', districtId: 'zm', units: 150, f: { usage: 2, age: 15, nile: 1 } }
})) {
  const r = e.valuate(inp); assert.ok(r.ok && r.evidence === 'sim', name + ' should succeed as simulation');
  console.log(name + ':', Math.round(r.market.value), 'ppu', Math.round(r.market.ppu), '| rent/yr', r.rent.ok ? Math.round(r.rent.annual) : 'n/a', '| conf', r.confidence.score, r.confidence.letter, '|', r.market.methods.map(m => `${m.key}:${Math.round(m.ppu)}`).join(' '), r.anchors ? '| anchors ' + r.anchors.items.length : '');
}
/* --- الأراضي: أسعار رسمية منشورة فقط --- */
{
  const L = require('../web/land-data.js'), at = (c, u, a, f) => e.valuate({ type: 'land', districtId: c, units: a, f: Object.assign({ usage: u }, f) }), sum = id => L.plots.filter(p => p.o.includes(id)).length;
  assert.ok(L.plots.every(p => p.p > 0 && p.o.length && p.o.every(id => L.offers.some(o => o.id === id && /^https:/.test(o.url) && /^2026-/.test(o.date)))), 'كل سعر له إعلان ورابط وتاريخ');
  assert.ok(L.offers.find(o => o.id === 'n08').n === 97 && sum('n08') === 97 && sum('n10') === 81 && sum('n11') === 74, 'عدد القطع كما في الإعلانات الثلاثة');
  const m = at('rnc', 1, 1000); assert.ok(m.ok && m.evidence === 'official' && m.mode === 'model' && m.market.low < m.market.value && m.market.value < m.market.high && m.comparables.every(c => /^https:/.test(c.url) && c.ppu > 0) && !m.rent.ok, 'تجاري: تقدير من قطع رسمية، وبلا إيجار لأنه بلا مصدر');
  assert.ok(Math.abs(m.market.ppu - Math.sqrt(m.market.methods[0].ppu * m.market.methods[1].ppu)) < 1, 'القيمة متوسط الرقمين');
  const d = at('roc', 2, 5000); assert.ok(d.mode === 'decree' && d.market.value === 3220 * 5000 && d.market.fixed && Math.abs(d.rent.annual - 165 * 5000) < 1e-6 && d.confidence.letter === 'C', 'صناعي: سعر القرار وإيجاره كما هما');
  for (const x of Object.values(e.land.IND)) assert.ok(Math.abs(x.year - x.ppu * .05) <= 5, 'الانتفاع نحو 5% من التمليك: ' + x.id);
  const h = at('rsz', 0, 500); assert.ok(h.mode === 'published' && h.market.ppu === 23620 && h.market.low === 21280 * 500);
  assert.ok(at('lsd', 2, 500).code === 'insufficient' && at('lms', 1, 900).code === 'insufficient' && at('lob', 0, 400).code === 'insufficient' && at('zm', 1, 500).code === 'invalid' && at('rnc', 1, 10).code === 'invalid', 'بلا سعر منشور = رفض بسبب');
  const far = at('lrs', 1, 900); assert.ok(far.widened && far.confidence.grade !== 'high' && far.comparables.every(c => c.districtId !== 'lrs'), 'مدينة بلا قطع من الاستخدام نفسه: بحث أوسع وموثوقية أقل');
  const q = e.evaluate().land; assert.ok(q.n > 200 && q.mdape < .2 && q.byTier[0].mdape <= q.byTier[2].mdape, 'الفرق مقاس بإخفاء القطعة'); console.log('land: hidden', q.n, 'median gap', (q.mdape * 100).toFixed(1) + '%', 'within 20%', Math.round(q.within20 * 100) + '%');
  assert.ok(e.valuate({ type: 'commercial', districtId: 'lob', units: 90, f: { usage: 1 } }).code === 'invalid', 'مدن الأراضي لا تدخل الأنواع التجريبية');
  const pm = e.priceMap('land', 'sale', '3'); assert.ok(pm.official && pm.cities.length > 5 && e.priceMap('land', 'rent').cities.length === 5);
  assert.strictEqual(e.parseListing('قطعة أرض تجارية 900 متر في العبور الجديدة').districtId, 'lno2');
}
const refuse = e.valuate({ type: 'hotel', districtId: 'hl', units: 80, f: { usage: 0, age: 10 } });
assert.strictEqual(refuse.ok, false); assert.strictEqual(refuse.code, 'insufficient');

/* --- القيمة المرجعية: لا رقم بلا مصدر، ولا قيمة مع نقص --- */
const doc = { year: new Date().getFullYear() - 20, cond: 'average' }, src = { source: 'مستند اختبار', date: '2026-01-01', enteredBy: 'أمل علي' };
assert.ok(e.refRows().every(r => r.status === 'missing' ? r.value == null && !r.source : r.source && r.date && r.url), 'كل رقم مرجعي مبدئي له مصدر وتاريخ ورابط، وإلا فهو ناقص');
assert.ok(e.refRows().every(r => r.status !== 'approved'), 'لا رقم معتمد قبل أن يعتمده شخص');
const r0 = e.reference(v, doc);
assert.ok(!r0.ok && r0.need.map(x => x.key).join() === 'far:rnc,fees' && Math.abs(r0.dep.pct - .4) < 1e-9, 'ناقصة: نسبة المباني والتكاليف غير المباشرة، وخصم 20 سنة من 50 = 40%');
assert.deepStrictEqual(e.reference(v, {}).ask.map(a => a.focus), ['f-dyear', 'f-dcond']);
assert.ok(e.reference(v, { year: doc.year, cond: 'poor' }).dep.pct > .4 && e.reference(v, { year: doc.year, cond: 'excellent' }).dep.pct < .4);
assert.strictEqual(e.reference(e.valuate({ type: 'commercial', districtId: 'nc', units: 90, f: { usage: 1 } }), doc), null, 'السكني فقط');
for (const bad of [{ value: 5000 }, { value: 5000, source: 'س', date: '2026-01-01' }, { value: 5000, source: 'مصدر' }, { value: 5000, source: 'مصدر', date: '2199-01-01' }, { value: -5, ...src }, { value: 5000, ...src, url: 'javascript:alert(1)' }, { value: 5000, ...src, enteredBy: '' }]) assert.ok(!e.setRef('build:2', bad).ok, JSON.stringify(bad));
assert.ok(!e.setRef('nope', { value: 1, ...src }).ok);
// أرقام اختبار حسابية فقط، وتُمسح بعده
for (const [k, x] of Object.entries({ 'land:rnc': 30000, 'build:2': 10000, 'far:rnc': 2, fees: 10, profit: 20 })) assert.ok(e.setRef(k, { value: x, ...src, date: '2026-12-16' }).ok, k);
const r1 = e.reference(v, doc); assert.ok(r1.ok && Math.abs(r1.ppu - (15000 + 6000) * 1.1 * 1.2) < 1e-6 && r1.status === 'review', 'المعادلة: (أرض ÷ نسبة المباني + بناء × (1 − الإهلاك)) × التكاليف × الربح');
assert.ok(e.reference(v, Object.assign({ view: 'النيل' }, doc)).viewSkipped, 'إطلالة بلا مصدر لا تغيّر القيمة');
assert.strictEqual(e.reference(Object.assign({}, v, { subject: Object.assign({}, v.subject, { f: Object.assign({}, v.subject.f, { completion: 2 }) }) }), {}).dep.pct, 0, 'تحت الإنشاء: لا خصم عمر');
const apiRef = e.handle('POST', '/api/v1/valuations', {}, { type: 'residential', districtId: 'rnc', units: 150, f: { usage: 0, finish: 2, completion: 1 }, building: { yearBuilt: doc.year, condition: 'average' } }).json.reference;
assert.ok(apiRef.available && apiRef.sources.length === 6 && apiRef.sources.every(s => s.source && s.date));
['land:rnc', 'build:2', 'far:rnc', 'fees', 'profit'].forEach(e.resetRef);
assert.ok(!e.reference(v, doc).ok && e.handle('GET', '/api/v1/reference-tables').json.groups.length === 6);

/* --- المكان: محافظة ومدينة ومكان، وسعر المكان يسبق سعر المدينة --- */
{
  const z = n => Object.assign({}, v, { sector: n }), land = (n, d) => e.reference(z(n), Object.assign({}, doc, d)).used.find(r => r.group === 'land');
  assert.strictEqual(land('التجمع الخامس').value, 24627.5, 'مكان بلا سعر يأخذ سعر المدينة'); assert.strictEqual(land('الحى الرابع').value, 25800, 'سعر المكان أولًا'); assert.strictEqual(land('', { land: 'الامتداد الجنوبي' }).value, 23455);
  // رقم فيه صفر زائد: لا يُحفظ إلا بتأكيد، ويبقى التنبيه لمن يعتمد
  const far10 = { value: 258000, ...src }; assert.ok(e.setRef('land:rnc:الحي الرابع', far10).confirm && /أكبر من ضعف/.test(e.refCheck('land:rnc:مكان جديد', 258000)) && !e.refCheck('land:rnc:مكان جديد', 26000));
  assert.ok(e.setRef('land:rnc:الحي الرابع', { ...far10, confirm: true }).row.flag); e.resetRef('land:rnc:الحي الرابع'); assert.strictEqual(e.refAt('land:rnc:الحي الرابع').value, 25800);
  // الاعتماد بإدخال مزدوج من المصدر: النطاق يُكتب طرفاه
  assert.ok(!e.approveRef('land:rnc', { by: 'خالد محمود' }).ok && e.approveRef('land:rnc', { by: 'خالد محمود', values: ['23455', '28500'] }).mismatch && e.approveRef('land:rnc', { by: 'خالد محمود', values: ['23,455', '٢٥٨٠٠'] }).ok); e.resetRef('land:rnc');
  const T = 'المحافظة\tالمدينة\tالمكان\tسعر المتر\tنوع السعر\tالتاريخ\tالمصدر\n' + ['القاهرة\tالقاهرة الجديدة\tالنرجس\t30000\tمزاد\t2026-10-01\tمستند أ', 'القاهرة\tالقاهرة الجديدة\tالنرجس\t34000\tمزاد علني\t2026-11-01\tمستند أ', 'الجيزة\tالقاهرة الجديدة\t\t30000\tطرح\t2026-10-01\tمستند أ', 'القاهرة\tمدينة مجهولة\t\t30000\tطرح\t2026-10-01\tمستند أ', 'الجيزة\tالشيخ زايد\tالحي 13 المجاورة 6\t236200\tطرح\t2026-10-01\tمستند أ', 'الإسكندرية\tالإسكندرية\t\t20000\tسعر\t2026-10-01\tمستند أ'].join('\n');
  const t = e.addLand(T, 'مدخل الجدول'); assert.ok(t.added === 2 && t.plots === 3 && t.errors.length === 3 && t.flagged.length === 1, JSON.stringify(t)); assert.ok(/لا تطابق/.test(t.errors[0].why) && t.errors.map(x => x.line).join() === '4,5,7');
  const nr = e.refAt('land:rnc:النرجس'); assert.ok(nr.value === 32000 && nr.status === 'review' && nr.date === '2026-11-01' && /وسيط 2/.test(nr.hint)); assert.ok(e.approveRef(nr.key, { by: 'خالد محمود', values: [30000, 34000] }).ok);
  assert.strictEqual(e.addLand(T, 'مدخل الجدول').dup, 2, 'الجدول نفسه مرة ثانية لا يغيّر شيئًا ولا يلغي الاعتماد'); assert.strictEqual(e.refAt(nr.key).status, 'approved'); e.resetRef(nr.key); e.resetRef('land:rsz:الحي 13 المجاورة 6'); assert.ok(!e.refRows().some(r => r.key === nr.key));
  const api = (b) => e.handle('POST', '/api/v1/reference-tables/land', {}, b), row = { governorate: 'القاهرة', city: 'القاهرة الجديدة', place: 'النرجس', pricePerMeter: 31000, basis: 'بيع مسجّل', date: '2026-11-01', source: 'مستند ب' };
  assert.ok(api({ rows: [row] }).status === 400 && api({ entity: 'جهة', rows: [{}] }).status === 400); const a = api({ entity: 'جهة اختبار', rows: [row] }); assert.ok(a.status === 201 && a.json.saved === 1 && a.json.status === 'review' && e.refAt(nr.key).status === 'review'); e.resetRef(nr.key);
}

/* --- الاعتماد: من يُدخل الرقم لا يعتمده --- */
assert.strictEqual(e.setRef('far:rnc', { value: 2, ...src, status: 'approved', by: 'أي اسم' }).row.status, 'review', 'الحفظ لا يعتمد أبدًا');
for (const by of ['', 'أم', 'أمل علي', 'امل  على']) assert.ok(!e.approveRef('far:rnc', { by, values: ['2'] }).ok, 'اعتماد مرفوض: ' + by);
assert.ok(!e.approveRef('fees', { by: 'خالد محمود' }).ok && !e.approveRef('nope', { by: 'خالد محمود' }).ok, 'لا اعتماد لرقم ناقص');
const ap = e.approveRef('far:rnc', { by: 'خالد محمود', values: ['٢'] }); assert.ok(ap.ok && ap.row.status === 'approved' && ap.row.approvedAt && ap.row.enteredBy === 'أمل علي' && !e.approveRef('far:rnc', { by: 'خالد محمود', values: ['2'] }).ok);
assert.ok(e.handle('GET', '/api/v1/reference-tables').json.groups.some(g => g.rows.some(r => r.key === 'far:rnc' && r.approvedBy === 'خالد محمود' && r.enteredBy === 'أمل علي')));
assert.strictEqual(e.setRef('far:rnc', { value: 3, ...src }).row.status, 'review', 'أي تعديل يلغي الاعتماد'); assert.ok(e.approveRef('far:rnc', { by: 'خالد محمود', values: ['3'] }).ok && e.unapproveRef('far:rnc') && e.refRows().find(r => r.key === 'far:rnc').status === 'review'); e.resetRef('far:rnc');

/* --- سلامة المكان والسعر --- */
assert.ok(rs.wrongCity > 0 && rs.extreme > 0 && rs.cityFixed > 0);
assert.ok(!e.real.rows.some(r => r.districtId !== 'alx' && /^(Alexandria|Smouha|Miami|Cleopatra|El Mandara|Seyouf|Sawari)$/.test(r.district)), 'لا إعلان من الإسكندرية داخل مدينة أخرى');
assert.ok(!e.real.rows.some(r => r.district === 'Madinaty' && r.districtId !== 'rmd') && !e.real.rows.some(r => r.districtId === 'alx' && r.compound === 'Zed'), 'مدينتي مدينة واحدة، وZed ليس في الإسكندرية');
const full = e.priceMap('residential', 'sale'), goun = full.places.find(p => p.ar === 'الجونة'); assert.ok(goun.ok && goun.inside.length === 1 && goun.p25 > 50000 && !full.places.some(p => p.ar === 'Encore'), 'Encore داخل الجونة، ونطاقها بلا أسعار شاذة');
assert.ok(full.places.find(p => p.ar === 'منتجعات الغردقة').same >= 15, 'تكرار السعر نفسه ظاهر');
const parts = Object.keys(e.UNIT_CLS).map(k => e.priceMap('residential', 'sale', k)); assert.strictEqual(parts.reduce((a, m) => a + m.all.n, 0), full.all.n, 'الأنواع الثلاثة تغطي كل الوحدات');
assert.ok(parts.every(m => m.breaks.join() === full.breaks.join() && m.cities.every(c => c.ok === (c.n >= 8))));
assert.strictEqual(e.handle('GET', '/api/v1/price-map', { type: 'residential', unitType: 'villa' }).json.unitType, 'villa'); assert.strictEqual(e.handle('GET', '/api/v1/price-map', { type: 'residential', unitType: 'x' }).status, 400);

/* --- الدقة --- */
const ev = e.evaluate(), rl = ev.real, pc = x => x ? `n=${x.n} MdAPE=${(x.mdape * 100).toFixed(1)}% ±10:${(x.within10 * 100).toFixed(0)}% ±20:${(x.within20 * 100).toFixed(0)}%` : '-';
console.log('REAL residential holdout:', pc(rl), 'coverage80=' + (rl.coverage * 100).toFixed(1) + '%', 'refused', rl.refused, '| by tier', rl.byTier.map(t => `${t.tier}:${(t.mdape * 100).toFixed(1)}%(n=${t.n})`).join(' '));
assert.ok(rl.n >= 80 && rl.mdape > .1 && rl.mdape < .3, 'دقة البيانات الفعلية ضمن المدى المتوقع لأسعار العرض');
assert.ok(rl.coverage > .7 && rl.coverage < .95, 'نطاق الـ80% لا يقل كثيرًا عن 80% فعليًا');
for (const t in ev.byType) if (!e.TYPES[t].real) console.log('SIM acc', t, 'sale', pc(ev.byType[t].sale), '| rent', pc(ev.byType[t].rent), '| refused', ev.byType[t].refused);

/* --- الخرائط والمؤشرات والتنبيهات --- */
const rm = e.priceMap('residential', 'sale'); assert.ok(rm.real && rm.govs.length === 6 && rm.cities.length === 11 && rm.zones.length >= 15);
const sumN = L => L.reduce((s, x) => s + x.n, 0);
for (const t of Object.keys(e.TYPES)) for (const k of ['sale', 'rent']) {
  const m = e.priceMap(t, k); console.log('map', t, k, m.real ? '(real)' : '(sim)', 'govs', m.govs.length, 'cities', m.cities.length, 'places', m.places.filter(p => p.ok).length + '/' + m.places.length, 'zones', m.zones.length);
  // كل سجل يظهر مرة واحدة في كل مستوى، وكل مكان كافي البيانات في منطقة متجانسة واحدة من مدينته
  assert.ok(sumN(m.govs) === m.all.n && sumN(m.cities) === m.all.n && sumN(m.places) === m.all.n);
  for (const p of m.places) { const z = m.zones.filter(x => x.places.includes(p.id)); assert.strictEqual(z.length, p.ok ? 1 : 0); if (p.ok) assert.ok(z[0].cityId === p.cityId && p.zone === z[0].id); }
}
for (const c of e.real.snapshot()) { const x = rm.cities.find(y => y.id === c.id); assert.ok(x.n === c.n && Math.abs(x.med - c.med) < 1, 'سعر المدينة في الخريطة يساوي سعرها في شاشة المصادر'); }
assert.strictEqual(e.priceMap('residential', 'rent').cities.length, 0, 'لا خريطة إيجار للسكني: الإيجارات المنشورة تُعرض قائمة'); { const RT = e.rentList(), r = e.handle('GET', '/api/v1/rents', {}); assert.ok(r.status === 200 && RT.length && RT.every(x => x.url && x.date && x.units > 0 && x.monthly > 0) && r.json.averages.length === 18); }
assert.strictEqual(e.priceMap('hotel', 'rent').cities.length, 0);
const gm = e.handle('GET', '/api/v1/price-map', { type: 'residential', gov: 'القاهرة' }).json; assert.ok(gm.governorates.length === 1 && gm.cities.length === 5 && gm.places.every(p => gm.cities.some(c => c.id === p.cityId)));
assert.strictEqual(e.handle('GET', '/api/v1/price-map', { type: 'residential', gov: 'أسوان' }).status, 404);
assert.ok(!e.marketIndex && !e.deviationAlerts && e.state.decisions.length === 0, 'لا مؤشر ولا قيم معلنة ولا قرارات مولّدة');
for (const p of ['market-index', 'deviation-alerts']) assert.strictEqual(e.handle('GET', '/api/v1/' + p).status, 404);
assert.ok(!e.calib && e.pastDecisions('residential', 'rnc').length === 0);

/* --- محلل الإعلانات وواجهات التكامل --- */
const pl = e.parseListing('شقة للبيع في التجمع الخامس داخل كمبوند 165 متر 3 غرف و2 حمام تشطيب فاخر. السعر 11.5 مليون جنيه مقدم 20% وتقسيط على 6 سنوات');
assert.strictEqual(pl.units, 165); assert.strictEqual(pl.districtId, 'rnc'); assert.strictEqual(pl.f.bed, 3); assert.strictEqual(pl.f.comp, 1); assert.strictEqual(pl.price, 11.5e6); assert.strictEqual(pl.pay.years, 6); assert.ok(Math.abs(pl.cash - 11.5e6 * pvRatio(.2, 6, .205)) < 1);
assert.strictEqual(e.parseListing('محل تجاري في مدينة نصر 60 متر بسعر 4 مليون جنيه').districtId, 'ns');
const api = e.handle('POST', '/api/v1/valuations', {}, { type: 'residential', districtId: 'alx', units: 140, f: { usage: 0, finish: 2 } });
assert.strictEqual(api.status, 200); assert.ok(!api.json.subject && api.json.evidence === 'real');
assert.strictEqual(e.handle('POST', '/api/v1/valuations', {}, { type: 'land', districtId: 'roc', units: 500, f: { usage: 1 } }).json.evidence, 'official');
assert.strictEqual(e.handle('POST', '/api/v1/valuations', {}, { type: 'residential', districtId: 'rgz', units: 100 }).status, 422);
const an = e.handle('GET', '/api/v1/market-anchors'); assert.ok(an.status === 200 && an.json.anchors.length === 14);
const hl = e.handle('GET', '/api/v1/health').json; assert.ok(hl.records.real === rs.clean && hl.records.simulated === e.stats.clean);
assert.ok(e.handle('GET', '/api/v1/meta').json.cities.length === 12);
assert.strictEqual(e.handle('GET', '/api/v1/price-map', { type: 'residential' }).json.evidence, 'real');
assert.strictEqual(e.handle('GET', '/api/v1/nope').status, 404);
// جدول العقارات معلومة القيمة: قراءة عربية، أخطاء مشروحة، وعدم خلط الفعلي بالمحاكاة
const pk = e.parseKnown('نوع العقار\tالمدينة\tالحي أو الكمبوند\tالمساحة\tالغرف\tالقيمة\tأساس القيمة\nشقة\tالقاهرة الجديدة\tالتجمع الخامس\t١٥٠\t3\t8 مليون\tصفقة\nشقة\tالقاهرة الجديدة\t\t150\t3\t\tصفقة');
assert.strictEqual(pk.rows.length, 1); assert.strictEqual(pk.errors.length, 1); assert.strictEqual(pk.errors[0].line, 3); assert.ok(pk.errors[0].why);
const sk = e.scoreKnown(pk.rows); assert.ok(sk.items[0].ok && sk.items[0].value === 8e6 && sk.real.n === 1 && !sk.sim);
const nDec = e.state.decisions.length, hs = e.scoreKnown(e.real.holdoutSample(12));
assert.ok(hs.real.n === 12 && hs.real.mdape < .6 && e.state.decisions.length === nDec);
assert.strictEqual(e.handle('POST', '/api/v1/accuracy-tests', {}, { table: '' }).status, 400);
/* --- الاعتراض وإعادة النظر --- */
{
  const dy = n => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 - n * 864e5).toISOString().slice(0, 10), val = () => e.valuate({ type: 'residential', districtId: 'rnc', units: 150, f: { usage: 0, finish: 2 } }).market.value, f0 = val();
  const mk = (at, approved) => e.addDecision({ at, by: 'سلمى', type: 'residential', districtId: 'rnc', summary: 'شقة', estimate: 1e6, approved, reason: 'اختبار' }).id, ago = n => new Date(Date.now() - n * 864e5).toISOString();
  const a = mk(ago(100), 2e6), ob = { reason: 'error', details: 'المساحة في العقد أقل', notifiedAt: dy(90), receivedAt: dy(10), by: 'كريم' };
  assert.ok(f0 > 0 && val() === f0, 'قرار اللجنة لا يغيّر تقدير عقار آخر'); assert.strictEqual(e.pastDecisions('residential', 'rnc').length, 1); assert.strictEqual(e.outcomeAr(e.state.decisions[0]), 'اللجنة عدّلت القيمة');
  for (const bad of [{ reason: 'x' }, { details: ' ' }, { notifiedAt: '' }, { notifiedAt: dy(200) }, { receivedAt: dy(95) }, { receivedAt: dy(-2) }, { by: '' }, { claimed: '-5' }]) assert.ok(!e.addObjection(a, Object.assign({}, ob, bad)).ok, 'يُرفض: ' + JSON.stringify(bad));
  const o = e.addObjection(a, ob).decision.objection;
  assert.ok(o.late && o.lastDay === dy(30) && o.due === dy(-20), '60 يومًا للاعتراض و30 يومًا للقرار');
  assert.strictEqual(e.pastDecisions('residential', 'rnc').length, 0, 'القرار المعترض عليه لا يُعرض مع السابقة');
  assert.ok(!e.addObjection(a, ob).ok, 'لا اعتراضان معًا');
  const rs2 = { outcome: 'amended', value: 1.2e6, reason: 'ثبت خطأ المساحة', by: 'هدى' };
  for (const bad of [{ by: 'كريم' }, { by: 'سلمي' }, { reason: '' }, { value: 2e6 }, { value: 0 }, { outcome: '' }]) assert.ok(!e.resolveObjection(a, Object.assign({}, rs2, bad)).ok, 'يُرفض: ' + JSON.stringify(bad));
  const d = e.resolveObjection(a, rs2).decision;
  assert.ok(d.approved === 1.2e6 && d.first.approved === 2e6 && d.first.by === 'سلمى' && d.objection.status === 'amended' && val() === f0, 'القيمة الجديدة تحل محل الأولى، والأولى محفوظة');
  assert.ok(!e.resolveObjection(a, rs2).ok && !e.addObjection(a, ob).ok, 'القرار نهائي');
  const b = mk(ago(5), 9e5); assert.strictEqual(e.handle('POST', '/api/v1/objections', {}, Object.assign({ decisionId: b }, ob, { notifiedAt: dy(3), receivedAt: dy(1) })).status, 201);
  assert.ok(e.state.decisions[0].objection.late === false && e.handle('POST', '/api/v1/objections/resolve', {}, { decisionId: b, outcome: 'upheld', reason: 'البيانات صحيحة', by: 'هدى' }).status === 200 && e.state.decisions[0].approved === 9e5 && !e.state.decisions[0].first);
  assert.ok(e.handle('GET', '/api/v1/objections', {}).json.objections.length === 2 && e.handle('POST', '/api/v1/objections', {}, { decisionId: 'D99' }).status === 404);
  // الحفظ والاسترجاع يبقيان الاعتراض كما هو
  const e2 = createEngine(), back = e2.addDecision(JSON.parse(JSON.stringify(d))); assert.ok(back.id === a && back.objection.status === 'amended' && back.first.approved === 2e6);
  // الطلبات: قرار قديم بلا طلب يأخذ رقمًا، والمسح يزيل الطلب وقراره ولا يتكرر رقمه
  e2.adoptDecisions(); e2.adoptDecisions(); assert.ok(e2.state.requests.length === 1 && e2.reqName(a) === 'طلب 1' && e2.workList()[0].missing.length === e2.docsFor('residential').length);
  e2.setDoc('T1', e2.docsFor('residential')[0].key, true); assert.strictEqual(e2.workList()[0].missing.length, e2.docsFor('residential').length - 1);
  e2.removeRequest('T1', 'سلمى'); assert.ok(!e2.state.requests.length && !e2.state.decisions.length && e2.state.audit[0].action === 'مسح طلب تجريبي' && e2.addDecision({ type: 'land', districtId: 'roc', estimate: 1, approved: 1 }).id === 'D2');
  assert.strictEqual(e2.outcomeAr({ approved: 1, estimate: 1 }), 'اللجنة وافقت على التقدير');
  { const b = { property: { type: 'land', districtId: 'roc', units: 2000, f: { usage: 1 } }, approved: 7e6 }; assert.ok(e2.handle('POST', '/api/v1/decisions', {}, b).status === 400 && e2.handle('POST', '/api/v1/decisions', {}, Object.assign({ by: 'لجنة التقييم' }, b)).status === 201); }
}
// فصل الأدوار: المقيّم يرسل، واللجنة تقرر أو تعيد، ومن يقرر غير من قيّم
{ const w = createEngine(), q = w.saveRequest({ type: 'residential', districtId: 'rnc', summary: 'شقة', estimate: 1e6, docs: {}, user: true }, 'سلمى'), st = () => w.workList()[0].status, dec = { type: 'residential', districtId: 'rnc', summary: 'شقة', estimate: 1e6, approved: 9e5, reason: 'اختبار', by: 'منار' };
  assert.ok(st() === 'draft' && !w.decideRequest(q.id, dec).ok && !w.sendRequest(q.id, { by: '' }).ok && w.sendRequest(q.id, { by: 'سلمى', note: 'ملاحظة' }).ok && st() === 'sent' && !w.sendRequest(q.id, { by: 'سلمى' }).ok);
  w.saveRequest({ id: q.id, type: 'residential', districtId: 'rnc', summary: 'شقة', estimate: 5e6, docs: {} }, 'سلمى'); assert.strictEqual(q.estimate, 1e6, 'لا تعديل والطلب عند اللجنة');
  assert.ok(w.returnRequest(q.id, { by: 'منار', why: '' }).field === 'why' && w.returnRequest(q.id, { by: 'سلمي', why: 'أرفق الصور' }).field === 'by' && w.returnRequest(q.id, { by: 'منار', why: 'أرفق الصور' }).ok && st() === 'back' && q.back.why === 'أرفق الصور');
  assert.ok(w.sendRequest(q.id, { by: 'سلمى' }).ok && q.back === null && w.decideRequest(q.id, Object.assign({}, dec, { by: 'سلمى' })).field === 'by' && w.state.decisions.length === 0 && w.decideRequest(q.id, dec).ok && st() === 'decided' && !w.returnRequest(q.id, { by: 'منار', why: 'أرفق الصور' }).ok);
  const w2 = createEngine(); w2.saveRequest(JSON.parse(JSON.stringify(Object.assign({}, q, { decisionId: null })))); assert.ok(w2.workList()[0].status === 'sent' && w2.handle('GET', '/api/v1/requests', {}).json.requests[0].sentAt, 'الإرسال يبقى بعد إعادة الفتح'); }
console.log('decisions', e.state.decisions.length, 'audit', e.state.audit.length, 'total ms', Date.now() - t0, '\nALL OK');
