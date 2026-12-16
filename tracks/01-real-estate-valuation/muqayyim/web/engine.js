/* مُقيِّم — محرك التقييم العقاري الاسترشادي (نموذج أولي). يعمل كما هو في المتصفح وفي Node.
   طبقتان من البيانات لا تختلطان:
   - السكني: إعلانات بيع فعلية (data-real.js، رخصة CC-BY-4.0). أسعار عرض لا صفقات منفذة.
   - الأراضي: أسعار طرح رسمية منشورة (land-data.js)، والحساب في land-model.js.
   - التجاري والصناعي والفندقي: سجلات محاكاة مولّدة ببذرة ثابتة لعرض المنهجية، وليست أسعار سوق. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-real.js'), require('./price-points.js'), require('./rent-points.js'), require('./rent-model.js'), require('./material-points.js'), require('./land-data.js'), require('./land-model.js'));
  else root.Muqayyim = factory(root.MuqayyimData, root.MuqayyimPoints, root.MuqayyimRents, root.MuqayyimRentModel, root.MuqayyimMaterials, root.MuqayyimLand, root.MuqayyimLandModel);
})(typeof self !== 'undefined' ? self : this, function (DATA0, POINTS, RENTS, RENTM, MATS, LAND, createLand) {
'use strict';

const SNAPSHOT = '2026-12-10';
const EXTENT = { lng0: 30.86, lng1: 31.86, lat0: 29.78, lat1: 30.36 };
const KX = 96.3, KY = 111;                       // كم لكل درجة عند خط عرض 30
const RATE = 0.205;                              // سجلات المحاكاة فقط. السكني الفعلي يأخذ المعدل من الجداول المرجعية (البند rate)
const toXY = (lat, lng) => [(lng - EXTENT.lng0) * KX, (EXTENT.lat1 - lat) * KY];
const toLatLng = (X, Y) => [EXTENT.lat1 - Y / KY, EXTENT.lng0 + X / KX];

const TYPES = {
  residential: { ar: 'سكني', unit: 'م²', real: true, disc: 0, rentDisc: 0, nSale: 0, nRent: 0 },
  commercial:  { ar: 'تجاري وإداري', unit: 'م²', growth: .014, prem: .10, disc: .09, rentDisc: .05, eps: .12, nSale: 480, nRent: 480 },
  industrial:  { ar: 'صناعي', unit: 'م² أرض', growth: .011, prem: .10, disc: .09, rentDisc: .05, eps: .13, nSale: 260, nRent: 130 },
  hotel:       { ar: 'فندقي', unit: 'غرفة', growth: .013, prem: .12, disc: .10, rentDisc: 0, eps: .14, nSale: 120, nRent: 0 },
  land:        { ar: 'أراضٍ', unit: 'م²', real: true, official: true, growth: .018, prem: .12, disc: 0, rentDisc: .05, eps: .12, nSale: 540, nRent: 120 }
};
const LAND_SIM_DISC = .10;                        // سجلات الأرض التجريبية تبقى داخليًا لطريقة تكلفة المصنع التجريبية فقط، ولا تظهر كأسعار أراضٍ
const TI = { residential: 0, commercial: 1, industrial: 2, hotel: 3, land: 4 };
const FINISH = ['بدون تشطيب', 'نصف تشطيب', 'تشطيب كامل', 'تشطيب فاخر'];
const COMPLETION = ['غير محدد', 'جاهز للسكن', 'تحت الإنشاء'];
const letterOf = s => s >= 80 ? 'A' : s >= 65 ? 'B' : s >= 48 ? 'C' : 'D';
const GRADE = { A: ['high', 'عالية'], B: ['high', 'جيدة'], C: ['medium', 'متوسطة'], D: ['low', 'منخفضة'] };
const VIEW = ['عادية', 'شارع رئيسي', 'حديقة', 'مميزة (نيل أو مساحة مفتوحة)'];
const USAGE = {
  residential: ['شقة أو استوديو', 'دوبلكس أو بنتهاوس', 'تاون هاوس أو توين هاوس', 'فيلا', 'شاليه'],
  commercial: ['محل تجاري', 'مكتب', 'مقر إداري'],
  industrial: ['مصنع', 'مخزن'],
  hotel: ['3 نجوم', '4 نجوم', '5 نجوم'],
  land: ['سكني: قطعة صغيرة', 'تجاري أو إداري', 'صناعي (مصنع)', 'مخازن أو لوجستي', 'خدمات (مدرسة، حضانة، طبي، نادٍ)', 'مشروع عمراني متكامل', 'سكني: بلوك عمارات']
};
const ADR = [2200, 4000, 8500];                  // متوسط سعر الغرفة الفندقية/ليلة حسب التصنيف (افتراض)
const BUILD_COST = [14000, 9000];                // تكلفة إحلال المتر: مصنع / مخزن (افتراض)
const SOURCES = [
  { id: 'p1', ar: 'منصة إعلانات عقارية (أ)', cls: 'إعلانات عقارية', lic: 'منشور للعموم — تُراجع شروط الاستخدام' },
  { id: 'p2', ar: 'منصة إعلانات عقارية (ب)', cls: 'إعلانات عقارية', lic: 'منشور للعموم — تُراجع شروط الاستخدام' },
  { id: 'dev', ar: 'مواقع المطورين العقاريين', cls: 'مشروعات ومطورون', lic: 'منشور للعموم' },
  { id: 'nuca', ar: 'أجهزة المدن الجديدة والمحليات', cls: 'جهات حكومية معلنة', lic: 'منشور للعموم' },
  { id: 'pm', ar: 'شركات إدارة وتأجير العقارات', cls: 'تأجير', lic: 'منشور للعموم — تُراجع شروط الاستخدام' },
  { id: 'auc', ar: 'مزادات معلنة', cls: 'مزادات', lic: 'منشور للعموم' }
];
const SRC = {}; SOURCES.forEach(s => SRC[s.id] = s);

// [المعرّف، الاسم، المحافظة، خط العرض، خط الطول، سعر متر سكني أساسي، معامل التجاري، معامل الأرض، أوزان الأنواع]
const DISTRICTS_RAW = [
  ['nc', 'التجمع الخامس', 'القاهرة', 30.010, 31.470, 62000, 1.5, .55, [10, 6, 0, 2, 8]],
  ['rh', 'الرحاب', 'القاهرة', 30.060, 31.495, 48000, 1.3, .50, [5, 2, 0, 0, 1]],
  ['md', 'مدينتي', 'القاهرة', 30.100, 31.640, 55000, 1.3, .50, [5, 2, 0, 0, 1]],
  ['ns', 'مدينة نصر', 'القاهرة', 30.055, 31.345, 36000, 1.6, 1.1, [9, 6, 0, 2, 2]],
  ['hp', 'مصر الجديدة', 'القاهرة', 30.090, 31.325, 45000, 1.6, 1.2, [7, 5, 0, 3, 1]],
  ['ma', 'المعادي', 'القاهرة', 29.962, 31.262, 48000, 1.4, 1.1, [7, 4, 0, 2, 2]],
  ['zm', 'الزمالك', 'القاهرة', 30.062, 31.220, 95000, 1.5, 1.6, [3, 2, 0, 3, 0]],
  ['dt', 'وسط البلد', 'القاهرة', 30.047, 31.240, 30000, 2.2, 1.5, [3, 7, 0, 3, 0]],
  ['mk', 'المقطم', 'القاهرة', 30.010, 31.300, 22000, 1.3, .80, [4, 2, 0, 0, 2]],
  ['sb', 'شبرا', 'القاهرة', 30.100, 31.245, 16000, 1.7, 1.2, [5, 3, 0, 0, 1]],
  ['hl', 'حلوان', 'القاهرة', 29.850, 31.335, 13000, 1.5, .80, [4, 2, 3, 0, 2]],
  ['cap', 'العاصمة الإدارية', 'القاهرة', 30.020, 31.760, 40000, 1.7, .50, [6, 6, 0, 2, 5]],
  ['sh', 'الشروق', 'القاهرة', 30.135, 31.610, 24000, 1.3, .45, [4, 2, 0, 0, 4]],
  ['bd', 'بدر', 'القاهرة', 30.140, 31.720, 13000, 1.3, .40, [3, 1, 5, 0, 4]],
  ['mh', 'المهندسين', 'الجيزة', 30.056, 31.200, 52000, 1.7, 1.4, [5, 5, 0, 1, 0]],
  ['dk', 'الدقي', 'الجيزة', 30.038, 31.210, 45000, 1.6, 1.3, [4, 4, 0, 2, 0]],
  ['hr', 'الهرم وفيصل', 'الجيزة', 30.005, 31.150, 17000, 1.7, 1.0, [8, 4, 0, 3, 1]],
  ['ha', 'حدائق الأهرام', 'الجيزة', 29.975, 31.095, 16000, 1.3, .60, [4, 1, 0, 1, 2]],
  ['sz', 'الشيخ زايد', 'الجيزة', 30.040, 30.985, 58000, 1.5, .55, [7, 5, 0, 1, 6]],
  ['oc', 'السادس من أكتوبر', 'الجيزة', 29.955, 30.925, 30000, 1.4, .50, [8, 4, 8, 2, 7]],
  ['ob', 'العبور', 'القليوبية', 30.220, 31.470, 22000, 1.3, .45, [4, 2, 7, 0, 4]],
  ['tr', 'العاشر من رمضان', 'الشرقية', 30.300, 31.740, 12000, 1.3, .40, [3, 1, 9, 0, 5]]
];
// مدن الطبقة الفعلية: [المعرّف، الاسم في المصدر، الاسم العربي، المحافظة، خط العرض، خط الطول، هامش العرض، هامش الطول، أسماء بديلة]
const CITY_RAW = [
  ['rnc', 'New Cairo', 'القاهرة الجديدة', 'القاهرة', 30.03, 31.47, .15, .2, ['القاهرة الجديدة', 'التجمع الخامس', 'التجمع']],
  ['rmd', 'Madinaty', 'مدينتي', 'القاهرة', 30.09, 31.65, .08, .08, ['مدينتي']],
  ['mst', 'Mostakbal City', 'مدينة المستقبل', 'القاهرة', 30.12, 31.62, .12, .15, ['مدينة المستقبل', 'مستقبل سيتي', 'المستقبل سيتي']],
  ['rca', 'New Capital', 'العاصمة الإدارية', 'القاهرة', 30.01, 31.73, .12, .2, ['العاصمة الإدارية', 'العاصمة الادارية', 'العاصمة الجديدة']],
  ['rcr', 'Cairo', 'القاهرة (باقي المناطق)', 'القاهرة', 30.05, 31.30, .15, .15, ['المعادي', 'مصر الجديدة', 'مدينة نصر', 'هليوبوليس']],
  ['rsz', 'Sheikh Zayed', 'الشيخ زايد', 'الجيزة', 30.04, 30.98, .12, .15, ['الشيخ زايد', 'زايد']],
  ['roc', '6th of October', 'السادس من أكتوبر', 'الجيزة', 29.96, 30.93, .15, .25, ['السادس من أكتوبر', 'أكتوبر', 'اكتوبر']],
  ['rgz', 'Giza', 'الجيزة', 'الجيزة', 30.01, 31.21, .15, .15, ['الجيزة']],
  ['alx', 'Alexandria', 'الإسكندرية', 'الإسكندرية', 31.20, 29.92, .40, .45, ['الإسكندرية', 'الاسكندرية', 'اسكندرية', 'سموحة']],
  ['nco', 'North Coast', 'الساحل الشمالي', 'مطروح', 30.98, 28.40, .4, 1.2, ['الساحل الشمالي', 'الساحل', 'العلمين', 'رأس الحكمة', 'راس الحكمة']],
  ['skh', 'Ain Sokhna', 'العين السخنة', 'السويس', 29.60, 32.34, .45, .35, ['العين السخنة', 'السخنة']],
  ['rds', 'Red Sea', 'البحر الأحمر', 'البحر الأحمر', 27.20, 33.80, .5, .35, ['البحر الأحمر', 'الغردقة', 'الجونة', 'سهل حشيش']]
];
const CITY_FIX = { 'New Cairo|Madinaty': 'Madinaty' };   // «مدينتي» مكتوبة في المصدر تحت مدينتين، فنجمعها في مدينة واحدة
// فئات الوحدات السكنية في الفلتر: [الاسم، أكواد الاستخدام]
// أنواع الوحدات على الخريطة وفي جدول الأسعار: كل نوع بسعره، ولا يُخلط نوعان في رقم واحد
const UNIT_CLS = { apt: ['شقق'], studio: ['استوديو'], duplex: ['دوبلكس وبنتهاوس'], town: ['تاون وتوين هاوس'], villa: ['فيلات'], chalet: ['شاليهات'] };
const clsOfUnit = f => f.usage === 0 ? (f.bed === 0 ? 'studio' : 'apt') : ['apt', 'duplex', 'town', 'villa', 'chalet'][f.usage];
/* المستندات المطلوبة: القائمة كما نشرتها دائرة الأراضي والأملاك في دبي (صفحة طلب التقييم، آخر تحديث 8 ديسمبر 2026). الجهة المصرية تعدّلها */
const DOCS = {
  url: 'https://dubailand.gov.ae/en/eservices/property-valuation',
  all: [['owner', 'خطاب من المالك وصورة من إثبات الشخصية'], ['map', 'خريطة أو مخطط الموقع ساري'], ['photos', 'صور حديثة للعقار']],
  built: [['area', 'بيان مساحة المباني'], ['units', 'بيان بعدد الوحدات'], ['costs', 'بيان مصروفات آخر 3 سنوات'], ['leases', 'عقود الإيجار']],
  hotel: [['area', 'بيان مساحة المباني'], ['rooms', 'أسعار الغرف وعدد المرافق والقاعات والمطاعم'], ['audit', 'مصروفات وأرباح آخر 3 سنوات من مكتب محاسبة معتمد'], ['contract', 'عقد إدارة الفندق'], ['tax', 'خطاب الضرائب']],
  land: [['noc', 'خطاب عدم ممانعة من المطور أو البنك'], ['deed', 'عقد البيع والشراء']]
};
const docsFor = type => DOCS.all.concat(type === 'hotel' ? DOCS.hotel : type === 'land' ? DOCS.land : type === 'residential' ? [] : DOCS.built).map(d => ({ key: d[0], ar: d[1] }));
/* معاينة المبنى: المعايير الخمسة لتصنيف المباني في دبي (64 سؤالًا، من 1 إلى 4 نجوم). أوزانها غير منشورة، لذلك لا نجمعها في درجة واحدة ولا تغيّر السعر */
const INSPECT = { url: 'https://www.khaleejtimes.com/business/property/dld-launches-building-classification-survey-project', items: [['tech', 'الحالة الهندسية والفنية'], ['green', 'الاستدامة'], ['papers', 'اكتمال المستندات'], ['safety', 'الصحة والسلامة'], ['admin', 'الإدارة والتمويل']] };
/* حدود الجودة من معيار IAAO لدراسات النسب (2013): COD للسكني من 5 إلى 15، وللوحدات الأخرى حتى 20 و25 للأراضي، وPRD من 0.98 إلى 1.03 */
const IAAO = { url: 'https://www.audits2.ga.gov/wp-content/uploads/2024/08/Standard_on_Ratio_Studies.pdf', prd: [.98, 1.03], cod: { residential: 15, commercial: 20, industrial: 20, hotel: 20, land: 25 } };
const DNORM = { 'Northern Expansion': 'Northern Expansions', '6 October City': '6th of October City' };   // توحيد كتابة أسماء الأحياء
const SUBMAP = { Apartment: 0, Studio: 0, Duplex: 1, Penthouse: 1, Townhouse: 2, 'Twin House': 2, Villa: 3, iVilla: 3, Chalet: 4 };
// أسماء أحياء عامة لا تصلح كمنطقة فرعية
const GENERIC = /^(Alexandria|Cairo|Giza|New Cairo|North Coast|Red Sea|Ain Sokhna|Suez|New Capital City|El Sheikh Zayed|Sheikh Zayed City|6th of October City|6 October City|Mostakbal City|Madinaty|Hurghada|)$|Compounds$|Future City$/;
const ZONE_AR = { 'The 5th Settlement': 'التجمع الخامس', 'Maadi': 'المعادي', 'Heliopolis': 'مصر الجديدة', 'Smouha': 'سموحة', 'El Gouna': 'الجونة', 'Hurghada Resorts': 'منتجعات الغردقة', 'Ras El Hekma': 'رأس الحكمة', 'New Zayed City': 'زايد الجديدة', '6th District': 'الحي السادس', 'Degla': 'دجلة', 'Sarayat Al Maadi': 'سرايات المعادي', 'King Mariout': 'كينج مريوط', 'Northern Expansions': 'التوسعات الشمالية', 'October Gardens': 'حدائق أكتوبر', 'Madinaty': 'مدينتي', 'Privado': 'بريفادو', 'Safaga': 'سفاجا', 'Suez': 'السويس', 'Northern Expansion': 'التوسعات الشمالية' };
const ALIASES = { nc: ['التجمع', 'القاهرة الجديدة'], oc: ['أكتوبر', 'اكتوبر'], sz: ['زايد'], hr: ['فيصل', 'الهرم'], hp: ['هليوبوليس'], cap: ['العاصمة'], tr: ['العاشر'], dt: ['وسط البلد', 'وسط القاهرة'] };

// خصائص كل نوع: المتغيرات، دالة تحويل السجل إلى متجه، ومجموعات العرض للمستخدم
const FEATS = {
  commercial: {
    keys: ['lnArea', 'shop', 'hq', 'front', 'fin1', 'fin2', 'shopUpper', 'offFloor', 'age'],
    x: r => { const f = r.f; return [Math.log(r.units / 100), +(f.usage === 0), +(f.usage === 2), f.front ? 1 : 0, +(f.finish === 1), +(f.finish >= 2), +(f.usage === 0 && f.floor > 0), f.usage !== 0 ? Math.min(f.floor, 10) / 10 : 0, f.age / 10]; },
    truth: [-.10, .47, -.10, .14, .06, .13, -.25, .02, -.05],
    groups: [['المساحة', [0]], ['نوع الاستخدام', [1, 2]], ['الواجهة على شارع رئيسي', [3]], ['مستوى التشطيب', [4, 5]], ['الدور', [6, 7]], ['عمر العقار', [8]]]
  },
  industrial: {
    keys: ['lnArea', 'ratio', 'ratioAge', 'wh', 'power'],
    x: r => { const f = r.f, ratio = f.built / r.units; return [Math.log(r.units / 2000), ratio, ratio * f.age / 10, +(f.usage === 1), f.power ? 1 : 0]; },
    groups: [['مساحة الأرض', [0]], ['نسبة المباني', [1]], ['عمر المباني', [2]], ['نوع النشاط', [3]], ['القدرة الكهربائية', [4]]]
  },
  hotel: {
    keys: ['star4', 'star5', 'lnRooms', 'age', 'nile'],
    x: r => { const f = r.f; return [+(f.usage === 1), +(f.usage === 2), Math.log(r.units / 120), f.age / 10, f.nile ? 1 : 0]; },
    groups: [['التصنيف الفندقي', [0, 1]], ['عدد الغرف', [2]], ['عمر المنشأة', [3]], ['الإطلالة', [4]]]
  },
  land: {
    keys: ['lnArea', 'zCom', 'zInd', 'corner', 'street', 'util'],
    x: r => { const f = r.f; return [Math.log(r.units / 600), +(f.usage === 1), +(f.usage === 2), f.corner ? 1 : 0, f.street ? 1 : 0, f.util ? 1 : 0]; },
    truth: [-.06, Math.log(1.4), Math.log(.55), .06, .08, .10],
    groups: [['المساحة', [0]], ['الاستخدام المخطط', [1, 2]], ['قطعة ناصية', [3]], ['شارع رئيسي', [4]], ['توصيل المرافق', [5]]]
  }
};
// مواصفات افتراضية لكل نوع تُستخدم حين تغيب خانة في جدول الاختبار
const REF = {
  commercial: { units: 100, f: { usage: 1, floor: 2, finish: 1, front: 0, age: 5 } },
  industrial: { units: 2000, f: { usage: 0, built: 1000, age: 10, power: 1 } },
  hotel: { units: 120, f: { usage: 1, age: 10, nile: 0 } },
  land: { units: 600, f: { usage: 0, corner: 0, street: 0, util: 1 } }
};

/* ---------- أدوات ---------- */
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.n = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * f()); };
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.w = (items, ws) => { let s = 0; for (const w of ws) s += w; let x = f() * s; for (let i = 0; i < items.length; i++) { x -= ws[i]; if (x < 0) return items[i]; } return items[items.length - 1]; };
  return f;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function quantile(arr, q) { if (!arr.length) return NaN; const a = arr.slice().sort((x, y) => x - y); const p = (a.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return a[lo] + (a[hi] - a[lo]) * (p - lo); }
const median = arr => quantile(arr, .5);
function wMedian(vals, ws) { const idx = vals.map((v, i) => i).sort((a, b) => vals[a] - vals[b]); let tot = 0; for (const w of ws) tot += w; let acc = 0; for (const i of idx) { acc += ws[i]; if (acc >= tot / 2) return vals[i]; } return vals[idx[idx.length - 1]]; }
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-12;
    for (let k = i + 1; k < n; k++) { const f = A[k][i] / d; if (!f) continue; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / (A[i][i] || 1e-12); }
  return x;
}
// نسبة القيمة الحالية لعقد تقسيط ربع سنوي إلى قيمته الاسمية
function pvRatio(down, years, rate) { const N = Math.round(years * 4); let s = 0; for (let k = 1; k <= N; k++) s += Math.pow(1 + rate, -k / 4); return down + (1 - down) * s / N; }
// السعر الكاش المكافئ اليوم. بلا مقدم معلن أو مدة لا يُحسب
function cashEq(price, pay, rate) { return !price ? null : !pay ? price : pay.down == null || !(pay.years > 0) ? null : price * pvRatio(pay.down, pay.years, rate == null ? RATE : rate); }
const hotelKeyValue = (adr, occ) => adr * occ * 365 / .65 * .35 / .10;   // إيرادات الغرف ÷ حصتها (65%) × هامش التشغيل (35%) ÷ معدل الرسملة (10%)
function dateFromMAgo(m, jitter) { const dt = new Date(Date.UTC(2026, 11, 10)); dt.setUTCMonth(dt.getUTCMonth() - m); dt.setUTCDate(dt.getUTCDate() - jitter); return dt.toISOString().slice(0, 10); }

/* ---------- الخريطة السعرية: محافظة ← مدينة ← حي ----------
   السعر = وسيط سعر الوحدة كما هو في السجلات، وهو الرقم نفسه في كل المستويات وفي شاشة المصادر.
   المنطقة المتجانسة = أماكن في المدينة نفسها لا يبعد سعرها عن وسط المجموعة أكثر من MAP_BAND. الحدّان إعدادات للنموذج الأولي تقررها الجهة. */
const MAP_MIN = { place: 6, city: 8 }, MAP_BAND = .12;
function buildMap(head, rows, cityOf, placeOf, homeOf) {
  const home = r => (r.pocketId && homeOf && homeOf[r.pocketId]) || r.pocketId || '';
  const stat = rs => { const v = rs.map(r => r.ppu); return { n: v.length, med: median(v), p25: quantile(v, .25), p75: quantile(v, .75), mix: head.real ? mixOf(rs) : null, inst: head.real ? rs.filter(r => r.pay).length : 0, comp: head.real ? rs.filter(r => r.f.comp).length : 0, total: head.real ? median(rs.map(r => r.ppu * r.units)) : null }; };
  const mixOf = rs => Object.keys(UNIT_CLS).map(k => [k, rs.filter(r => clsOfUnit(r.f) === k).length]).filter(x => x[1]);
  const by = (rs, key) => { const g = new Map(); for (const r of rs) { const k = key(r); if (!g.has(k)) g.set(k, []); g.get(k).push(r); } return g; };
  const out = Object.assign({ govs: [], cities: [], places: [], zones: [], min: MAP_MIN, band: MAP_BAND }, head, { breaks: [] }, { all: Object.assign(stat(rows), { ok: rows.length >= (head.min || MAP_MIN).city }) });
  for (const [gov, gr] of by(rows, r => cityOf(r.districtId).gov)) {
    const g = Object.assign({ id: gov, ar: gov, cities: [] }, stat(gr)); g.ok = g.n >= out.min.city; out.govs.push(g);
    for (const [cid, cr] of by(gr, r => r.districtId)) {
      const d = cityOf(cid), c = Object.assign({ id: cid, ar: d.ar, gov, lat: d.lat, lng: d.lng, places: [], zones: [] }, stat(cr)); c.ok = c.n >= out.min.city; out.cities.push(c); g.cities.push(cid);
      const named = [], rest = [];
      for (const [pid, pr] of by(cr, home)) { if (pid && pr.length >= MAP_MIN.place) named.push([pid, pr]); else rest.push.apply(rest, pr); }
      const add = (pid, pr) => { const at = pid ? placeOf(pid, pr, d) : null, p = Object.assign({ id: cid + (pid ? '|' + pid : '|rest'), cityId: cid, zoneId: pid || null, rest: !pid, ar: pid ? head.placeName(pid) : 'أماكن أخرى', lat: at ? at[0] : null, lng: at ? at[1] : null, zone: null }, stat(pr)); p.ok = p.n >= out.min.place; out.places.push(p); c.places.push(p.id); p.rows = pr; return p; };
      const ps = named.map(x => add(x[0], x[1])); if (rest.length) ps.push(add(null, rest));
      // ضم الأماكن المتقاربة سعريًا داخل المدينة، من الأغلى إلى الأرخص
      let z = null;
      for (const p of ps.filter(x => x.ok).sort((a, b) => b.med - a.med)) {
        if (!z || Math.abs(Math.log(p.med / median(z.rows.map(r => r.ppu)))) > MAP_BAND) { z = { id: 'Z' + (out.zones.length + 1), cityId: cid, places: [], rows: [] }; out.zones.push(z); c.zones.push(z.id); }
        z.places.push(p.id); z.rows = z.rows.concat(p.rows); p.zone = z.id;
      }
    }
  }
  out.zones.forEach(z => { Object.assign(z, stat(z.rows)); delete z.rows; });
  for (const p of out.places) {
    if (homeOf) p.inside = Array.from(new Set(p.rows.filter(r => r.pocketId && r.pocketId !== p.zoneId && homeOf[r.pocketId] === p.zoneId).map(r => r.pocketId)));
    // إعلانات لها سعر المتر المعلن نفسه بالضبط (3 فأكثر): قد تكون من بائع واحد
    if (head.real) { const g = {}; for (const r of p.rows) { const k = Math.round(r.ask / r.units / 25); g[k] = (g[k] || 0) + 1; } p.same = Object.values(g).filter(x => x >= 3).reduce((a, b) => a + b, 0); }
    delete p.rows;
  }
  for (const k of ['govs', 'cities', 'places', 'zones']) out[k].sort((a, b) => b.med - a.med);
  const num = {}; out.zones.forEach((z, i) => { num[z.cityId] = (num[z.cityId] || 0) + 1; z.no = num[z.cityId]; z.name = cityOf(z.cityId).ar + '، منطقة ' + z.no; z.rank = i + 1; });
  const ok = out.places.filter(p => p.ok).map(p => p.med); if (head.breaks) out.breaks = head.breaks; else if (ok.length > 5) out.breaks = [1, 2, 3, 4].map(i => { const q = quantile(ok, i / 5), p = Math.pow(10, Math.floor(Math.log10(q)) - 2); return Math.round(q / p) * p; });   // الحد مقرَّب كما يُعرض، فلا يخالف اللون الرقم المكتوب
  out.bandOf = v => { if (!out.breaks.length) return null; let k = 0; for (const b of out.breaks) if (v > b) k++; return { no: k, from: k ? out.breaks[k - 1] : null, to: k < 4 ? out.breaks[k] : null }; };
  delete out.placeName; return out;
}
function describe(rec) {
  const f = rec.f, u = USAGE[rec.type][f.usage];
  switch (rec.type) {
    case 'residential': return `${u} · ${f.finish >= 0 ? FINISH[f.finish] : 'تشطيب غير محدد'}${f.bed ? ' · ' + f.bed + ' غرف' : ''}${f.completion === 2 ? ' · تحت الإنشاء' : ''}`;
    case 'commercial': return `${u} · ${FINISH[Math.min(f.finish, 2)]} · ${f.floor === 0 ? 'دور أرضي' : 'الدور ' + f.floor}${f.front ? ' · واجهة رئيسية' : ''}`;
    case 'industrial': return `${u} · مبانٍ ${Math.round(f.built)} م² · عمر ${f.age} سنة`;
    case 'hotel': return `فندق ${u} · عمر ${f.age} سنة${f.nile ? ' · إطلالة نيلية' : ''}`;
    default: return `أرض ${u}${f.corner ? ' · ناصية' : ''}${f.street ? ' · شارع رئيسي' : ''}${f.util ? ' · مرافق' : ''}`;
  }
}

/* ---------- استخراج بيانات إعلان من نص عربي حر (قواعد نصية؛ يقابله في الإنتاج نموذج لغوي) ---------- */
function parseListing(text, districts, cities, rate, landCities) {
  const t = String(text || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/٪/g, '%').replace(/،/g, ',');
  const num = s => parseFloat(String(s).replace(/,/g, ''));
  const AR = '(?![\\u0600-\\u06FF])';
  const out = { type: null, f: {}, found: [] };
  const hit = (label, value) => out.found.push({ label, value });
  let m;
  const kinds = [[/فيلا/, 'residential', 3], [/تاون ?هاوس|توين ?هاوس/, 'residential', 2], [/دوبلكس|بنتهاوس/, 'residential', 1], [/شاليه/, 'residential', 4], [/شقة|شقه|استوديو/, 'residential', 0], [/محل/, 'commercial', 0], [/مقر إداري|مقر اداري|مبنى إداري|مبنى اداري/, 'commercial', 2], [/مكتب/, 'commercial', 1], [/مصنع/, 'industrial', 0], [/مخزن/, 'industrial', 1], [/فندق/, 'hotel', 1], [/قطعة أرض|قطعة ارض|أرض|ارض/, 'land', 0]];
  for (const [re, type, usage] of kinds) if (re.test(t)) { out.type = type; out.f.usage = usage; hit('نوع العقار', type === 'land' ? TYPES.land.ar : TYPES[type].ar + ' — ' + (type === 'hotel' ? 'فندق' : USAGE[type][usage])); break; }
  if ((m = t.match(new RegExp('(\\d[\\d,.]*)\\s*(?:م2|م²|متر\\s*مربع|متر|م' + AR + ')')))) { out.units = num(m[1]); hit('المساحة', out.units + ' م²'); }
  if (out.type === 'residential') {
    // السكني يُقيَّم على الطبقة الفعلية: نطابق المدينة بأطول اسم بديل يرد في النص
    let best = null; for (const c of cities || []) for (const n of c.aliases) if (t.includes(n) && (!best || n.length > best.n.length)) best = { c, n };
    if (best) { out.districtId = best.c.id; hit('المدينة', best.c.ar); }
    if (/كمبوند|كومباوند|كمباوند/.test(t)) { out.f.comp = 1; hit('داخل كمبوند', 'نعم'); }
    if (/استلام فوري|جاهز/.test(t)) { out.f.completion = 1; hit('حالة التسليم', COMPLETION[1]); } else if (/تحت الإنشاء|تحت الانشاء|استلام 20\d\d/.test(t)) { out.f.completion = 2; hit('حالة التسليم', COMPLETION[2]); }
    if ((m = t.match(/(\d+)\s*حمام/))) { out.f.bath = num(m[1]); hit('الحمّامات', String(out.f.bath)); }
  } else if (out.type === 'land') {
    const nt = t.replace(/[أإ]/g, 'ا'); let b = null; for (const c of landCities || []) for (const n of [c.ar].concat(c.alt || [], c.id === 'rnc' ? ['التجمع'] : c.id === 'roc' ? ['السادس من أكتوبر'] : [])) { const k = n.replace(/[أإ]/g, 'ا'); if (nt.includes(k) && (!b || k.length > b.l)) b = { c, l: k.length }; }
    if (b) { out.districtId = b.c.id; hit('المدينة', b.c.ar); }
    out.f.usage = /مخزن|مخازن|لوجست/.test(t) ? 3 : /صناعي|مصنع/.test(t) ? 2 : /تجار|إدار|ادار/.test(t) ? 1 : /مدرسة|حضانة|طبي|مستشفى|نادي/.test(t) ? 4 : /عمراني/.test(t) ? 5 : /بلوك|عمارات/.test(t) ? 6 : 0; hit('الاستخدام', USAGE.land[out.f.usage]);
  } else for (const d of districts) { const names = [d.ar].concat(ALIASES[d.id] || []); if (names.some(n => t.includes(n))) { out.districtId = d.id; hit('المنطقة', d.ar); break; } }
  const ORD = { 'أرضي': 0, 'ارضي': 0, 'أول': 1, 'اول': 1, 'ثاني': 2, 'ثالث': 3, 'رابع': 4, 'خامس': 5, 'سادس': 6, 'سابع': 7, 'ثامن': 8, 'تاسع': 9, 'عاشر': 10 };
  if ((m = t.match(/(?:الدور|دور|الطابق)\s+(?:ال)?(أرضي|ارضي|أول|اول|ثاني|ثالث|رابع|خامس|سادس|سابع|ثامن|تاسع|عاشر|\d+)/))) { out.f.floor = m[1] in ORD ? ORD[m[1]] : num(m[1]); hit('الدور', out.f.floor === 0 ? 'أرضي' : String(out.f.floor)); }
  if (/فاخر|سوبر لوكس|الترا/.test(t)) out.f.finish = 3; else if (/نصف تشطيب|نص تشطيب/.test(t)) out.f.finish = 1; else if (/بدون تشطيب|طوب أحمر|طوب احمر|على المحارة/.test(t)) out.f.finish = 0; else if (/تشطيب كامل|كامل التشطيب|متشطب|لوكس/.test(t)) out.f.finish = 2;
  if (out.f.finish != null) hit('التشطيب', FINISH[out.f.finish]);
  if (/نيل|مساحة مفتوحة|بحري مفتوح/.test(t)) out.f.view = 3; else if (/حديقة|جاردن|لاند ?سكيب/.test(t)) out.f.view = 2; else if (/شارع رئيسي|شارع رئيسى/.test(t)) out.f.view = 1;
  if (out.f.view != null) hit('الإطلالة', VIEW[out.f.view]);
  if (/شارع رئيسي|شارع رئيسى/.test(t)) { out.f.front = 1; out.f.street = 1; }
  if (/ناصية|ناصيه/.test(t)) { out.f.corner = 1; hit('ناصية', 'نعم'); }
  if (/مصعد|أسانسير|اسانسير/.test(t)) { out.f.elev = 1; hit('مصعد', 'نعم'); }
  if ((m = t.match(/عمر(?:ه|ها| العقار)?\s*(\d+)\s*(?:سنة|سنوات|سنين)/))) { out.f.age = num(m[1]); hit('عمر العقار', out.f.age + ' سنة'); }
  if ((m = t.match(/(\d+)\s*غرف/))) { out.rooms = num(m[1]); out.f.bed = out.rooms; hit('الغرف', String(out.rooms)); }
  const UNIT = { 'مليون': 1e6, 'ألف': 1e3, 'الف': 1e3 };
  m = t.match(new RegExp('(\\d[\\d,.]*)\\s*(مليون|ألف|الف)?\\s*(?:جنيه|ج\\.م|جم' + AR + ')')) || t.match(/(?:السعر|بسعر|مطلوب)\s*:?\s*(\d[\d,.]*)\s*(مليون|ألف|الف)?/);
  if (m) { out.price = num(m[1]) * (UNIT[m[2]] || 1); hit('السعر المعلن', Math.round(out.price).toLocaleString('en-US') + ' جنيه'); }
  const dn = t.match(/مقدم\s*(\d+)\s*%/) || t.match(/(\d+)\s*%\s*مقدم/);
  const yr = t.match(/(?:تقسيط|أقساط|اقساط|قسط)[^\d]{0,25}(\d+)\s*(?:سنوات|سنين|سنة)/);
  if (yr) {
    out.pay = { down: dn ? num(dn[1]) / 100 : null, years: num(yr[1]) };
    hit('نظام السداد', `تقسيط على ${out.pay.years} سنوات${out.pay.down == null ? '' : ` بمقدم ${Math.round(out.pay.down * 100)}%`}`);
  }
  const cash = cashEq(out.price, out.pay, rate);
  if (out.pay && out.price) hit('يساوي كاش اليوم', cash ? Math.round(cash).toLocaleString('en-US') + ' جنيه' : 'لا يُحسب: المقدم غير مذكور');
  if (cash) out.cash = Math.round(cash);
  if (cash && out.units) hit('سعر المتر كاش', Math.round(cash / out.units).toLocaleString('en-US') + ' جنيه/م²');
  return out;
}

/* ==================================================================== */
function createEngine(opts) {
  opts = opts || {};
  const DATA = opts.data || DATA0;   // ملف إعلانات شهر آخر بالشكل نفسه
  const R = rng(opts.seed || 20261214);

  /* ---------- المناطق والقطاعات ---------- */
  const districts = DISTRICTS_RAW.map(a => {
    const [X, Y] = toXY(a[3], a[4]);
    const mults = [1.15, 1, .87], rot = Math.floor(R() * 3);
    const pockets = ['أ', 'ب', 'ج'].map((nm, i) => { const ang = R() * 6.283 + i * 2.1, rad = 1.0 + R() * 1.4; return { id: a[0] + '-' + i, ar: 'قطاع ' + nm, X: X + Math.cos(ang) * rad, Y: Y + Math.sin(ang) * rad, mult: mults[(i + rot) % 3] * Math.exp(R.n() * .02) }; });
    return { id: a[0], ar: a[1], gov: a[2], lat: a[3], lng: a[4], base: a[5], com: a[6], land: a[7], w: a[8], X, Y, pockets };
  });
  const D = {}, P = {}; districts.forEach(d => { D[d.id] = d; d.pockets.forEach(p => { P[p.id] = p; p.districtId = d.id; }); });
  const neighbors = {};
  districts.forEach(a => { neighbors[a.id] = new Set(); districts.forEach(b => { if (a === b) return; const km = Math.hypot(a.X - b.X, a.Y - b.Y); if (km <= 9 || (Math.abs(Math.log(a.base / b.base)) <= .2 && km <= 30)) neighbors[a.id].add(b.id); }); });

  /* ---------- توليد السجلات التجريبية ---------- */
  const yieldG = (type, d) => type === 'residential' ? .055 * Math.pow(45000 / d.base, .15) : type === 'commercial' ? .105 : type === 'industrial' ? .09 : .04;
  const tf = (m, g) => Math.exp(-g * m + .015 * Math.sin(m / 2.5));
  let seq = 0;
  function genOne(type, kind) {
    const T = TYPES[type], d = R.w(districts, districts.map(x => x.w[TI[type]])), p = R.pick(d.pockets);
    const X = p.X + R.n() * 1.0, Y = p.Y + R.n() * 1.0;
    const mAgo = Math.min(23, Math.floor(24 * Math.pow(R(), 1.5)));
    const f = {}; let units;
    if (type === 'residential') {
      f.usage = R.w([0, 1, 2], [.8, .08, .12]);
      units = f.usage === 2 ? clamp(Math.exp(Math.log(330) + R.n() * .3), 200, 700) : f.usage === 1 ? clamp(Math.exp(Math.log(240) + R.n() * .2), 170, 380) : clamp(Math.exp(Math.log(130) + R.n() * .3), 55, 320);
      f.floor = f.usage === 2 ? 0 : f.usage === 1 ? 1 + Math.floor(R() * 6) : Math.floor(R() * 13);
      f.finish = R.w([0, 1, 2, 3], [.15, .2, .45, .2]); f.view = R.w([0, 1, 2, 3], [.6, .2, .14, .06]);
      f.age = Math.floor(R() * R() * 40); f.elev = (f.floor > 4 || R() < .6) ? 1 : 0;
    } else if (type === 'commercial') {
      f.usage = R.w([0, 1, 2], [.45, .4, .15]);
      units = f.usage === 0 ? clamp(Math.exp(Math.log(70) + R.n() * .5), 20, 300) : f.usage === 1 ? clamp(Math.exp(Math.log(120) + R.n() * .4), 40, 400) : clamp(Math.exp(Math.log(800) + R.n() * .5), 300, 3000);
      f.floor = f.usage === 0 ? (R() < .75 ? 0 : 1) : 1 + Math.floor(R() * 10);
      f.front = R() < .4 ? 1 : 0; f.finish = R.w([0, 1, 2], [.3, .4, .3]); f.age = Math.floor(R() * R() * 35);
    } else if (type === 'industrial') {
      f.usage = R.w([0, 1], [.65, .35]); units = clamp(Math.exp(Math.log(2500) + R.n() * .7), 600, 15000);
      f.built = Math.round(units * (.35 + .35 * R())); f.age = Math.floor(R() * 35); f.power = R() < .6 ? 1 : 0;
    } else if (type === 'hotel') {
      f.usage = R.w([0, 1, 2], [.35, .4, .25]); units = clamp(Math.exp(Math.log(120) + R.n() * .5), 30, 500);
      f.age = Math.floor(R() * 45); f.nile = (['zm', 'dt', 'dk', 'ma'].includes(d.id) && R() < .5) ? 1 : 0;
    } else {
      f.usage = d.w[2] > 0 ? R.w([0, 1, 2], [.5, .2, .3]) : R.w([0, 1], [.75, .25]);
      units = clamp(Math.exp(Math.log(600) + R.n() * .6), 150, 10000);
      f.corner = R() < .25 ? 1 : 0; f.street = R() < .3 ? 1 : 0; f.util = R() < .7 ? 1 : 0;
    }
    units = Math.round(units);
    const rec = { id: 'R' + (++seq), type, kind, districtId: d.id, pocketId: p.id, X, Y, units, f, mAgo };
    const eps = R.n() * T.eps; let sale;
    if (type === 'industrial') {
      const dep = Math.min(.025 * f.age, .6);
      sale = (d.base * d.land * .55 * p.mult + (f.built / units) * BUILD_COST[f.usage] * (1 - dep)) * (f.power ? 1.08 : 1) * Math.pow(units / 2000, -.04) * Math.exp(eps);
    } else if (type === 'hotel') {
      f.adr = Math.round(ADR[f.usage] * Math.pow(d.base / 45000, .35) * (f.nile ? 1.15 : 1) * Math.exp(R.n() * .08) / 10) * 10;
      f.occ = Math.round((.60 + .14 * R()) * 100) / 100;
      sale = hotelKeyValue(f.adr, f.occ) * Math.exp(-.05 * Math.log(units / 120) - .04 * f.age / 10 + eps);
    } else {
      const base = type === 'residential' ? d.base : type === 'commercial' ? d.base * d.com : d.base * d.land;
      sale = base * p.mult * Math.exp(dot(FEATS[type].truth, FEATS[type].x(rec)) + eps);
    }
    let askPpu;
    if (kind === 'rent') {
      const rent = sale * yieldG(type, d) / 12 * Math.exp(R.n() * .07);
      rec.true = rent; askPpu = rent * tf(mAgo, T.growth * .8) * (1.04 + R.n() * .02);
      rec.source = R.w(['pm', 'p1', 'p2'], [.4, .35, .25]);
    } else {
      rec.true = sale; askPpu = sale * tf(mAgo, T.growth) * (1 + T.prem + R.n() * .03) * Math.exp(R.n() * .03);
      rec.source = type === 'land' ? R.w(['p1', 'p2', 'nuca', 'auc'], [.4, .25, .25, .1]) : R.w(['p1', 'p2', 'dev', 'nuca', 'auc'], [.45, .3, .15, .07, .03]);
      if (['residential', 'commercial', 'land'].includes(type) && R() < (rec.source === 'dev' ? .8 : .22)) rec.pay = { down: R.pick([.1, .15, .2, .25, .3]), years: 3 + Math.floor(R() * 6) };
    }
    const total = askPpu * units / (rec.pay ? pvRatio(rec.pay.down, rec.pay.years, RATE) : 1);
    rec.ask = kind === 'rent' ? Math.round(total / 50) * 50 : Math.round(total / 1000) * 1000;
    rec.date = dateFromMAgo(mAgo, Math.floor(R() * 27));
    rec.test = R() < .2;
    return rec;
  }
  const raw = [];
  for (const type of Object.keys(TYPES)) {
    for (let i = 0; i < TYPES[type].nSale; i++) raw.push(genOne(type, 'sale'));
    for (let i = 0; i < TYPES[type].nRent; i++) raw.push(genOne(type, 'rent'));
  }
  // تكرارات بين المنصات وأخطاء إدخال، كما يحدث في البيانات المجمّعة فعليًا
  const base0 = raw.length;
  for (let i = 0; i < base0; i++) {
    const r = raw[i];
    if (r.kind === 'sale' && R() < .06) raw.push(Object.assign({}, r, { id: 'R' + (++seq), source: r.source === 'p1' ? 'p2' : 'p1', ask: Math.round(r.ask * (1 + (R() - .5) * .02) / 1000) * 1000, dup: true, test: false }));
    else if (R() < .008) { r.ask = r.ask * (R() < .5 ? 10 : .1); r.typo = true; r.test = false; }
  }

  /* ---------- التنقية: تكرارات ← مكافئ نقدي ← قيم شاذة ---------- */
  const shown = r => !TYPES[r.type].real, stats = { raw: raw.filter(shown).length, duplicates: 0, installments: 0, outliers: 0 };
  const seen = new Set(); let rows = [];
  for (const r of raw) {
    const key = [r.type, r.kind, r.districtId, r.units, r.X.toFixed(3), r.Y.toFixed(3)].join('|');
    if (seen.has(key)) { if (shown(r)) stats.duplicates++; continue; }
    seen.add(key);
    if (r.pay) { r.cashEq = r.ask * pvRatio(r.pay.down, r.pay.years, RATE); if (shown(r)) stats.installments++; } else r.cashEq = r.ask;
    r.ppu = r.cashEq / r.units;
    rows.push(r);
  }
  const grp = {};
  for (const r of rows) (grp[r.type + r.kind + r.districtId] = grp[r.type + r.kind + r.districtId] || []).push(Math.log(r.ppu));
  const gmed = {}; for (const k in grp) gmed[k] = median(grp[k]);
  rows = rows.filter(r => { const bad = Math.abs(Math.log(r.ppu) - gmed[r.type + r.kind + r.districtId]) > 1.2; if (bad && shown(r)) stats.outliers++; return !bad; });
  stats.clean = rows.filter(shown).length; stats.test = rows.filter(r => r.test && shown(r)).length; stats.train = stats.clean - stats.test;
  stats.byType = {}; for (const t of Object.keys(TYPES)) stats.byType[t] = { sale: 0, rent: 0, districts: new Set() };
  stats.bySource = {}; SOURCES.forEach(s => stats.bySource[s.id] = { count: 0, latest: '' });
  for (const r of rows) { if (!shown(r)) continue; const b = stats.byType[r.type]; b[r.kind]++; b.districts.add(r.districtId); const s = stats.bySource[r.source]; s.count++; if (r.date > s.latest) s.latest = r.date; }
  for (const t in stats.byType) stats.byType[t].districts = stats.byType[t].districts.size;

  const MODEL_AR = 'توقّع نموذج الذكاء الاصطناعي';
  /* ---------- النموذج الإحصائي: انحدار لوغاريتمي + أثر المنطقة + تصحيح مكاني ---------- */
  function fit(type, kind) {
    const tr = rows.filter(r => r.type === type && r.kind === kind && !r.test);
    if (tr.length < 30) return null;
    const F = FEATS[type], K = F.keys.length, nD = districts.length, Pn = 2 + K + nD;
    const dIdx = {}; districts.forEach((d, i) => dIdx[d.id] = i);
    const A = Array.from({ length: Pn }, () => new Array(Pn).fill(0)), b = new Array(Pn).fill(0);
    const xs = tr.map(r => { const v = new Array(Pn).fill(0), fx = F.x(r); v[0] = 1; for (let k = 0; k < K; k++) v[1 + k] = fx[k]; v[1 + K] = r.mAgo / 12; v[2 + K + dIdx[r.districtId]] = 1; return v; });
    const y = tr.map(r => Math.log(r.ppu));
    for (let i = 0; i < tr.length; i++) { const v = xs[i], nz = []; for (let j = 0; j < Pn; j++) if (v[j]) nz.push(j); for (const a of nz) { b[a] += v[a] * y[i]; for (const c of nz) A[a][c] += v[a] * v[c]; } }
    for (let j = 1; j < Pn; j++) A[j][j] += .02;
    const beta = solve(A, b);
    const m = { type, kind, rows: tr, b0: beta[0], bf: beta.slice(1, 1 + K), bt: beta[1 + K], byD: {}, dCount: {}, xbar: {} };
    const feRaw = {}; districts.forEach((d, i) => { feRaw[d.id] = beta[2 + K + i]; m.dCount[d.id] = 0; });
    const sum = new Array(K).fill(0);
    tr.forEach((r, i) => { r.res = y[i] - dot(beta, xs[i]); (m.byD[r.districtId] = m.byD[r.districtId] || []).push(r); m.dCount[r.districtId]++; const fx = xs[i]; const xb = m.xbar[r.districtId] = m.xbar[r.districtId] || new Array(K).fill(0); for (let k = 0; k < K; k++) { xb[k] += fx[1 + k]; sum[k] += fx[1 + k]; } });
    for (const id in m.xbar) m.xbar[id] = m.xbar[id].map(v => v / m.dCount[id]);
    m.xbarAll = sum.map(v => v / tr.length);
    m.fe = id => { if (m.dCount[id] >= 3) return feRaw[id]; let s = 0, n = 0; for (const nb of neighbors[id]) if (m.dCount[nb] >= 3) { s += feRaw[nb] * m.dCount[nb]; n += m.dCount[nb]; } return n ? s / n : null; };
    let fs = 0, fn = 0; for (const id in feRaw) if (m.dCount[id] >= 3) { fs += feRaw[id] * m.dCount[id]; fn += m.dCount[id]; }
    m.feMean = fs / fn;
    m.spatial = (X, Y) => { let sw = 0, sr = 0; for (const r of tr) { const dx = r.X - X, dy = r.Y - Y, d2 = dx * dx + dy * dy; if (d2 > 16) continue; const w = Math.exp(-d2 / 2.88); sw += w; sr += w * r.res; } return sr / (sw + 1.5); };
    let ss = 0;
    for (let i = 0; i < tr.length; i++) { const a = tr[i]; let sw = 0, sr = 0; for (let j = 0; j < tr.length; j++) { if (i === j) continue; const c = tr[j], dx = c.X - a.X, dy = c.Y - a.Y, d2 = dx * dx + dy * dy; if (d2 > 16) continue; const w = Math.exp(-d2 / 2.88); sw += w; sr += w * c.res; } a.sp = sr / (sw + 1.5); ss += (a.res - a.sp) * (a.res - a.sp); }
    m.sigma = Math.sqrt(ss / tr.length);
    return m;
  }
  const models = {};
  for (const type of Object.keys(TYPES)) { if (TYPES[type].real && type !== 'land') continue; for (const kind of type === 'land' ? ['sale'] : ['sale', 'rent']) { const m = fit(type, kind); if (m) models[type + ':' + kind] = m; } }

  /* ---------- قرارات اللجان وسجل التدقيق ---------- */
  const state = { decisions: [], audit: [], requests: [], removed: [], contracts: [], monthly: [], materials: [] };
  // قرارات سابقة من النوع نفسه في المنطقة نفسها: تُعرض للعلم فقط، ولا يغيّر أي قرار تقدير عقار آخر
  const pastDecisions = (type, districtId, skipId) => state.decisions.filter(d => d.type === type && d.districtId === districtId && d.id !== skipId && !(d.objection && d.objection.status === 'open'));
  // رقم لا يتكرر حتى بعد مسح طلب
  const nextId = (p, L) => p + (L.concat(state.removed).reduce((a, x) => [x.id, x.decisionId].reduce((b, i) => i && i[0] === p && +i.slice(1) > b ? +i.slice(1) : b, a), 0) + 1);
  /* ---------- أسعار من مصادر أخرى: للمقارنة ومتابعة التغيّر، ولا تدخل في القيمة ---------- */
  const CHECK_FAR = 1.5, CHECK_CLS = { apt: 'apt', studio: 'apt', duplex: 'apt', town: 'villa', villa: 'villa', chalet: 'chalet' };   // الحد 1.5 اختيار تصميم
  const PARENT = { 'دجلة': 'المعادي', 'سرايات المعادي': 'المعادي', 'Skyline': 'المعادي', 'Redwood Tower': 'مصر الجديدة', 'سموحة': 'حي شرق', 'منتجعات الغردقة': 'الغردقة' };
  const pointOf = (s, r) => ({ portal: s.portal || '', src: s.src, url: s.url, month: s.month, basis: s.basis, cityId: r[0], place: r[1], cls: r[2], med: r[3], lo: r[4], hi: r[5], n: r[6] });
  const points = () => POINTS.sources.reduce((a, s) => a.concat(s.rows.map(r => pointOf(s, r))), []).concat(state.monthly);
  // السعر المنشور لنفس المكان والنوع: الأحدث أولًا. top أعلى حد معتاد في كل المصادر، وbottom أقل حد
  function checkPoint(cityId, place, cls, o) {
    o = o || {}; const k = CHECK_CLS[cls], names = place ? [place].concat(o.own ? [] : PARENT[place] || []) : [], all = points().filter(p => p.cityId === cityId && p.n >= MAP_MIN.city && p.lo && p.hi && !(o.skip && p.src.includes(o.skip))), L = all.filter(p => p.cls === k).sort((a, b) => a.month < b.month ? 1 : -1);
    const same = names.map(nm => L.filter(x => x.place === nm)).find(x => x.length) || (o.placeOnly || cityId === 'rcr' ? [] : L.filter(x => !x.place)); if (!same.length) return null;
    return Object.assign({}, same[0], { top: Math.max.apply(null, same.map(x => x.hi)), bottom: Math.min.apply(null, same.map(x => x.lo)) });
  }
  // أماكن لها سعر منشور ولا إعلانات كافية عندنا: يختارها المقيّم فيرى السعر المنشور بدل تقدير من أماكن بعيدة عنها
  const extraPlaces = cityId => ['rcr', 'rgz'].includes(cityId) ? Array.from(new Set(points().filter(p => p.cityId === cityId && p.place).map(p => p.place))).filter(nm => !D[cityId].zones.some(z => z.ar === nm)).sort((a, b) => a.localeCompare(b, 'ar')) : [];
  // تغيّر السعر: لا يُحسب إلا بين شهرين من المصدر نفسه للمكان والنوع نفسه، لأن اختلاف المصدر يغيّر العينة لا السعر
  function priceSeries(cityId, cls) {
    const g = {}; for (const p of points()) if (p.cityId === cityId && (!cls || p.cls === cls)) (g[[p.portal || p.src, p.place, p.cls].join('|')] = g[[p.portal || p.src, p.place, p.cls].join('|')] || []).push(p);
    return Object.values(g).map(L => { L.sort((a, b) => a.month < b.month ? -1 : 1); const a = L[0], b = L[L.length - 1]; return { src: a.portal ? b.portal : a.src, url: b.url || a.url, place: a.place, cls: a.cls, points: L, change: L.length > 1 ? b.med / a.med - 1 : null }; }).sort((x, y) => y.points.length - x.points.length || (x.place < y.place ? -1 : 1));
  }
  function addMonthly(text, by) {
    const t = parseTable(text, [['city', /مدينة|منطقة|city/i], ['place', /حي|مكان|كمبوند|place/i], ['kind', /نوع|type/i], ['month', /شهر|month/i], ['med', /سعر|وسيط|median|price/i], ['n', /عدد|count/i], ['src', /مصدر|source/i]], ['city', 'place', 'kind', 'month', 'med', 'n', 'src']), out = [];
    for (const { line, c } of t.rows) {
      const ct = findCity(c.city, true), kd = KNOWN_KINDS.find(k => k[0].test(c.kind || '')), med = kNum(c.med), n = kNum(c.n), m = String(c.month || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).match(/(20\d\d)[-\/](\d{1,2})/), why = !ct ? 'المدينة غير معروفة' : !kd || kd[1] !== 'residential' ? 'نوع الوحدة غير مفهوم' : !m || +m[2] < 1 || +m[2] > 12 ? 'اكتب الشهر هكذا: 2026-11' : !(med >= 1000) ? 'سعر المتر ناقص' : !(n > 0) ? 'عدد العقارات ناقص' : !c.src ? 'المصدر ناقص' : '';
      if (why) { t.errors.push({ line, why }); continue; }
      out.push({ src: c.src.slice(0, 80), url: '', month: m[1] + '-' + m[2].padStart(2, '0'), basis: 'أدخله ' + (by || 'مسؤول النظام'), cityId: ct.id, place: (c.place || '').slice(0, 60), cls: /استوديو|studio/i.test(c.kind) ? 'studio' : ['apt', 'duplex', 'town', 'villa', 'chalet'][kd[2](c.kind)], med, lo: null, hi: null, n });
    }
    for (const p of out) { const i = state.monthly.findIndex(x => ['src', 'month', 'cityId', 'place', 'cls'].every(k => x[k] === p[k])); if (i >= 0) state.monthly[i] = p; else state.monthly.push(p); }
    if (out.length) log('إضافة أسعار شهرية', `${out.length} صف`, by);
    return { added: out.length, errors: t.errors };
  }

  /* ---------- عقود إيجار مسجّلة: إذا كفت لمكان ونوع، حلّت محل العائد المنشور ---------- */
  function rentFrom(cityId, zoneId, f) {
    const cls = clsOfUnit(f), L = state.contracts.filter(r => r.cityId === cityId && r.cls === cls), Z = zoneId ? L.filter(r => r.zoneId === zoneId) : [], use = Z.length >= MAP_MIN.place ? Z : L.length >= MAP_MIN.city ? L : null; if (!use) return null;
    const v = use.map(r => r.monthly / r.units); return { n: use.length, med: median(v), p25: quantile(v, .25), p75: quantile(v, .75), place: use === Z ? P[zoneId].ar : D[cityId].ar };
  }
  // إيجارات منشورة: وسيط إيجار المتر للوحدات غير المفروشة من المجموعة نفسها. مدينة العقار أولًا، ثم المدن الثلاث معًا إذا قلّت
  const rentList = () => RENTS.sources.reduce((L, x) => L.concat(x.rows.map(r => ({ src: x.src, url: x.url, date: x.date, cityId: r[0], place: r[1], cls: r[2], comp: !!r[3], furnished: !!r[4], units: r[5], monthly: r[6] }))), []);
  const RENT_CITIES = ['rnc', 'rsz', 'roc'], rentAvg = () => RENTS.avg.rows.map(r => ({ cityId: RENTS.avg.cityId, place: r[0], monthly: r[1], src: RENTS.avg.src + '، نقلًا عن ' + RENTS.avg.via, url: RENTS.avg.url, date: RENTS.avg.date }));
  const avgRentOf = (cityId, place) => { const A = rentAvg().filter(x => x.cityId === cityId), hit = nm => nm && A.find(x => x.place === nm); return hit(place) || hit(PARENT[place]) || null; };
  /* إيجار الوحدة بمواصفاتها: إيجار المكان × أثر كل صفة. الأرقام محسوبة من إعلانات إيجار فعلية في tools/build-rent-model.js */
  const rentPlaces = cityId => { const m = {}; for (const cls of ['apt', 'house']) for (const p of RENTM[cls].places[cityId] || []) { const x = m[p[0]] = m[p[0]] || { ar: p[0], n: 0, unf: 0, comp: !!p[4], apt: 0, house: 0 }; x.n += p[2]; x.unf += p[3]; x[cls] = p[2]; } return Object.values(m).sort((a, b) => b.n - a.n); };
  const rentCities = () => RL.cities.filter(c => RENTM.apt.city[c.id] || RENTM.house.city[c.id]).map(c => c.id);
  const RENT_AR = { compound: 'داخل كمبوند', furnished: 'مفروشة بالكامل', partly: 'نصف مفروشة (مطبخ وأجهزة)', ultra: 'تشطيب فاخر (ألترا سوبر لوكس)', noElev: 'بلا أسانسير', high: 'الدور الثالث أو أعلى', ground: 'دور أرضي', first: 'أول سكن', ac: 'تكييف مركزي', kit: 'مطبخ مجهّز بالأجهزة', maid: 'غرفة خدمة', gym: 'جيم مشترك', garden: 'حديقة خاصة', pool: 'حمام سباحة خاص', park: 'جراج مغطى', water: 'إطلالة على مياه', street: 'على شارع رئيسي', metro: 'مترو على أقل من 1 كم', hosp: 'مستشفى على أقل من 1 كم', mall: 'مول على أقل من 1 كم', school: 'مدرسة على أقل من 1 كم' };
  // كل الصفات التي قسناها، ما له أثر وما ليس له
  const rentFactors = house => { const M = RENTM[house ? 'house' : 'apt']; return M.info.map(x => ({ key: x.k, ar: RENT_AR[x.k], n: x.n, pct: M.coef[x.k] ? Math.exp(M.coef[x.k]) - 1 : x.pct, used: !!M.coef[x.k] })); };   // نسبة الصفة المستخدمة هي نفسها التي في الحساب
  function rentEstimate(o) {
    o = o || {}; const house = !!o.house, M = RENTM[house ? 'house' : 'apt'], ct = M.city[o.cityId], area = +o.area, ps = M.places[o.cityId] || [], hit = [].concat(o.place || []).filter(Boolean).map(nm => ps.find(p => kNorm(p[0]) === kNorm(nm))).find(Boolean);
    if (!D[o.cityId] || !D[o.cityId].real || !ct && !hit) return { ok: false, reason: 'لا توجد إيجارات كافية في هذه المدينة.' };
    if (!hit && ['rcr', 'rgz'].includes(o.cityId)) return { ok: false, reason: [].concat(o.place || []).some(Boolean) ? 'لا توجد إعلانات إيجار كافية في ' + [].concat(o.place).find(Boolean) + '، وإيجارات الأحياء القريبة مختلفة.' : 'اختر الحي. إيجارات الأحياء هنا متباعدة جدًا، فرقم واحد لها كلها يكون مضللًا.' };
    if (!(area >= 20 && area <= 3000)) return { ok: false, reason: 'المساحة يجب أن تكون بين 20 و3,000 م².' };
    const c = M.coef, inf = k => M.info.find(x => x.k === k) || {}, floor = o.floor === '' || o.floor == null ? null : +o.floor, comp = o.comp == null || o.comp === '' ? !!(hit && hit[4]) : !!+o.comp, sp = ((hit ? hit[5] : ct[2]) || [])[comp ? 0 : 1], row = sp || (hit ? [hit[1], hit[2]] : ct), where = hit ? hit[0] : D[o.cityId].ar, steps = [], notes = [], base = Math.exp(row[0] + c.area * Math.log(area)); let v = base;
    const add = (k, pct, n, label) => { v *= 1 + pct; steps.push({ key: k, label: label || RENT_AR[k], pct, n, value: v }); }, coef = k => { if (c[k]) add(k, Math.exp(c[k]) - 1, inf(k).n); };
    if (comp) coef('compound');
    if (o.fur === 'yes') coef('furnished'); else if (o.fur === 'partly') { if (c.partly) coef('partly'); else notes.push('نصف الفرش لم يظهر له فرق واضح في الفيلات.'); }
    if (o.fin === 'ultra') coef('ultra');
    if (!house && o.elev === 'no') { const b = M.noElevBy.high; if (floor != null && floor >= 3) add('noElev', b.pct, b.n, 'بلا أسانسير والدور ' + floor); else if (floor == null) coef('noElev'); else notes.push('عدم وجود أسانسير لم يظهر له فرق واضح تحت الدور الثالث.'); }
    if (!house && floor === 0) coef('ground');
    for (const k of ['first', 'kit', 'maid', 'gym', 'garden', 'pool']) if (o[k]) { if (c[k]) coef(k); else notes.push('«' + RENT_AR[k] + '» لم يظهر له فرق واضح في الإعلانات.'); }
    if ([].concat(o.place || []).some(Boolean) && !hit) notes.push('لا توجد إعلانات إيجار كافية للمكان نفسه، فالرقم من متوسط ' + D[o.cityId].ar + '.');
    if (area < M.areas[0] || area > M.areas[1]) notes.push('المساحة خارج المعتاد في إعلانات الإيجار (' + M.areas.map(x => x.toLocaleString('en-US')).join(' إلى ') + ' م²)، فالرقم أقل دقة.');
    if (hit && hit[3] < MAP_MIN.city && o.fur !== 'yes') notes.push('أغلب المعروض في ' + where + ' مفروش. رقم غير المفروش محسوب بفرق الفرش في باقي الأماكن.');
    return { ok: true, house, where, cityId: o.cityId, n: row[1], unf: hit ? hit[3] : null, area, base, baseLabel: (house ? 'فيلا أو تاون هاوس' : 'شقة') + ' غير مفروشة، ' + area.toLocaleString('en-US') + ' م²، في ' + where, steps, notes, monthly: v, low: v * Math.exp(M.lo), high: v * Math.exp(M.hi), comp, test: M.test, src: RENTM.src, url: RENTM.url, month: RENTM.month };
  }
  function rentPublished(cityId, zoneId, f, units, x) {
    x = x || {}; const z = zoneId ? P[zoneId] : null, house = f.usage === 2 || f.usage === 3, comp = !!(f.comp || z && z.compound), cls = clsOfUnit(f), e = cls === 'chalet' ? { ok: false } : rentEstimate({ cityId, house, area: units, place: [x.place, z && z.ar, z && z.name, z && PARENT[z.ar]], comp, fur: x.fur, fin: f.finish === 3 ? 'ultra' : '', elev: x.elev, floor: x.floor, first: x.first, kit: x.kit, maid: x.maid, garden: x.garden, gym: x.gym, pool: x.pool });
    if (e.ok) { if (f.completion === 2 || f.finish === 0 || f.finish === 1) e.notes.push('الوحدة لم يكتمل تشطيبها. الرقم هو إيجارها بعد التشطيب.');
      return { ok: true, model: true, published: true, n: e.n, monthly: e.monthly, annual: e.monthly * 12, low: e.low * 12, high: e.high * 12, ppuMonthly: e.monthly / units, where: e.where, base: e.base, baseLabel: e.baseLabel, steps: e.steps, notes: e.notes, test: e.test, sources: [{ name: e.src, url: e.url, date: e.month + '-04' }], method: 'نبدأ بإيجار ' + e.baseLabel + '، من ' + e.n.toLocaleString('en-US') + ' إعلان إيجار، ثم نعدّله بأثر كل صفة.' }; }
    if (RENT_CITIES.includes(cityId) && cls !== 'chalet') {
      const L = rentList().filter(r => !r.furnished && (r.cls === 'town' || r.cls === 'villa') === house && (house || r.comp === comp)), own = L.filter(r => r.cityId === cityId), use = own.length >= MAP_MIN.city ? own : L.length >= MAP_MIN.city ? L : null;
      if (use) {
        const v = use.map(r => r.monthly / r.units), med = median(v), cs = RENT_CITIES.filter(c => use.some(r => r.cityId === c)), where = cs.map(c => D[c].ar).join(' و');
        return { ok: true, published: true, n: use.length, monthly: med * units, annual: med * units * 12, low: quantile(v, .25) * units * 12, high: quantile(v, .75) * units * 12, ppuMonthly: med, where, group: house ? 'تاون هاوس وفيلات' : comp ? 'شقق داخل كمبوند' : 'شقق خارج الكمبوند',
          examples: use.slice().sort((x, y) => Math.abs(Math.log(x.units / units)) - Math.abs(Math.log(y.units / units)) || (x.cityId === cityId ? -1 : 1)).slice(0, 5), sources: RENTS.sources.filter(x => use.some(r => r.url === x.url)).map(x => ({ name: x.src + '، ' + x.title, url: x.url, date: x.date })),
          method: `وسيط إيجار المتر في ${use.length} وحدة غير مفروشة معروضة للإيجار (${house ? 'تاون هاوس وفيلات' : comp ? 'شقق داخل كمبوند' : 'شقق خارج الكمبوند'}) في ${where}: ${Math.round(med).toLocaleString('en-US')} جنيه × ${units.toLocaleString('en-US')} م². النطاق هو نصف هذه الإيجارات الأوسط.` };
      }
    }
    const av = cls === 'apt' && !comp ? avgRentOf(cityId, z && z.ar) : null;
    if (av) return { ok: true, avgOnly: true, monthly: av.monthly, annual: av.monthly * 12, low: null, high: null, ppuMonthly: null, where: av.place, sources: [{ name: av.src, url: av.url, date: av.date }], method: `متوسط إيجار شقة في ${av.place} كما نُشر. المصدر لا يذكر المساحة، فلا يتغير الرقم مع مساحة وحدتك.` };
    return { ok: false, reason: 'لا توجد إيجارات منشورة كافية لهذا النوع هنا، فلا نُصدر رقمًا. يمكن إضافة عقود إيجار مسجّلة من «إدخال الأرقام واعتمادها».' };
  }
  function addContracts(text, by) {
    const t = parseTable(text, [['city', /مدينة|منطقة|city/i], ['place', /حي|كمبوند|مجم|place|zone/i], ['kind', /نوع|type/i], ['units', /مساحة|area/i], ['bed', /غرف|bed/i], ['rent', /[إا]يجار|rent/i], ['date', /تاريخ|date/i]], ['city', 'place', 'kind', 'units', 'bed', 'rent', 'date']), out = [];
    for (const { line, c } of t.rows) {
      const ct = findCity(c.city, true), kd = KNOWN_KINDS.find(k => k[0].test(c.kind || '')), units = kNum(c.units), rent = kNum(c.rent), dt = String(c.date || '').match(/^\s*(20\d\d)-(\d\d)(-\d\d)?\s*$/), why = !ct ? 'المدينة غير معروفة أو بلا بيانات بيع' : !kd || kd[1] !== 'residential' ? 'نوع الوحدة غير مفهوم. المتاح الآن السكني' : !(units >= 20 && units <= 3000) ? 'المساحة ناقصة أو غير منطقية' : !(rent > 0) ? 'الإيجار الشهري ناقص' : !dt ? 'اكتب تاريخ العقد هكذا: 2026-11-01' : '';
      if (why) { t.errors.push({ line, why }); continue; }
      const zn = kNorm(c.place), z = zn && ct.zones.find(x => [x.ar, x.name].some(n => kNorm(n) === zn)), usage = kd[2](c.kind);
      out.push({ cityId: ct.id, zoneId: z ? z.id : null, cls: clsOfUnit({ usage, bed: /استوديو|studio/i.test(c.kind) ? 0 : 1 }), units, monthly: rent, date: c.date.trim() });
    }
    const key = r => [r.cityId, r.zoneId, r.cls, r.units, r.monthly, r.date].join('|'), have = new Set(state.contracts.map(key)); let dup = 0;
    for (const r of out) { if (have.has(key(r))) { dup++; continue; } have.add(key(r)); state.contracts.push(r); }
    if (out.length - dup) log('إضافة عقود إيجار', `${out.length - dup} عقد`, by);
    return { added: out.length - dup, dup, errors: t.errors };
  }
  const contractStat = () => { const g = {}; for (const r of state.contracts) (g[r.cityId + '|' + r.cls] = g[r.cityId + '|' + r.cls] || []).push(r.monthly / r.units); return Object.entries(g).map(([k, v]) => ({ city: D[k.split('|')[0]].ar, cls: k.split('|')[1], n: v.length, ok: v.length >= MAP_MIN.city, med: median(v) })).sort((a, b) => b.n - a.n); };
  function parseTable(text, defs, order) {
    const lines = String(text || '').replace(/\r/g, '').split('\n').filter(l => l.trim()), rows = [], errors = []; if (!lines.length) return { rows, errors };
    const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',', first = splitRow(lines[0], sep); let cols = first.map(h => (defs.find(d => d[1].test(h)) || [])[0]); const head = new Set(cols.filter(Boolean)).size >= 3 && !first.some(x => kNum(x) > 0); if (!head) cols = order;
    lines.slice(head ? 1 : 0, 5001).forEach((l, i) => { const c = {}; splitRow(l, sep).forEach((v, k) => { if (cols[k] && c[cols[k]] == null) c[cols[k]] = v; }); rows.push({ line: i + (head ? 2 : 1), c }); });
    return { rows, errors };
  }
  function findCity(name) { const cn = kNorm(name); if (!cn) return null; let best = null; for (const c of RL.cities) for (const n of [c.ar, c.key].concat(c.aliases)) { const k = kNorm(n); if ((cn === k || cn.includes(k)) && (!best || k.length > best.l)) best = { c, l: k.length }; } return best && best.c; }

  /* ---------- قياس الجودة: COD وPRD من معيار IAAO ---------- */
  function qualityOf(pairs) {
    if (pairs.length < 5) return { n: pairs.length, ok: false };
    const r = pairs.map(p => p.est / p.value), md = median(r), mean = r.reduce((a, b) => a + b, 0) / r.length, w = pairs.reduce((a, p) => a + p.est, 0) / pairs.reduce((a, p) => a + p.value, 0);
    return { n: r.length, ok: true, ratio: md, cod: 100 * r.reduce((a, x) => a + Math.abs(x - md), 0) / r.length / md, prd: mean / w };
  }
  // على إعلانات مخفية عن النموذج: أسعار عرض. وعلى جدول المستخدم: ما أساسه صفقة أو تقييم
  function qualityAsk() { const it = scoreKnown(RL.holdoutSample(1e4).map(x => Object.assign({ noCheck: true, anyPlace: true }, x))).items.filter(x => x.ok).map(x => ({ est: x.est, value: x.value, cls: clsOfUnit(x.input.f) })); return { all: qualityOf(it), byCls: Object.keys(UNIT_CLS).map(k => Object.assign({ cls: k, ar: UNIT_CLS[k][0] }, qualityOf(it.filter(x => x.cls === k)))).filter(x => x.n) }; }
  const qualityDeals = items => { const d = items.filter(x => x.ok && x.basis === 'deal'), T = {}; d.forEach(x => { (T[x.input.type] = T[x.input.type] || []).push({ est: x.est, value: x.value }); }); return Object.keys(T).map(t => Object.assign({ type: t, ar: TYPES[t].ar }, qualityOf(T[t]))); };

  /* ---------- الطلبات: قائمة شغل ومتابعة حالة ---------- */
  const REQ_ST = { draft: 'لم يُرسل إلى اللجنة بعد', back: 'أعادته اللجنة للمقيّم', sent: 'ينتظر قرار اللجنة', decided: 'صدر قرار اللجنة', objection: 'اعتراض قيد المراجعة', final: 'قرار نهائي بعد اعتراض' };
  const docLog = (q, by) => { const L = docsFor(q.type), t = `المستندات: ${L.filter(d => q.docs[d.key]).length} من ${L.length}`, last = q.log[q.log.length - 1], at = new Date().toISOString(); if (last && /^المستندات:/.test(last.t)) Object.assign(last, { at, by, t }); else q.log.push({ at, by, t }); };
  function saveRequest(r, by) {
    let q = r.id && state.requests.find(x => x.id === r.id); const now = new Date().toISOString(), at = r.at || now;
    if (q && q.sent) return q;   // الطلب عند اللجنة: لا يتغير حتى تعيده
    if (!q) { q = { id: r.id || nextId('T', state.requests), at, by: by || r.by || 'مقيّم', log: r.log || [{ at, by: by || 'مقيّم', t: 'حُفظ الطلب' }], decisionId: r.decisionId || null, sent: r.sent || null, back: r.back || null, user: !!r.user }; state.requests.unshift(q); }
    else if (q.estimate && Math.abs(q.estimate / r.estimate - 1) > 5e-4) q.log.push({ at: now, by: by || 'مقيّم', t: 'أُعيد الحساب بعد تعديل البيانات' });
    const had = q.docs ? docsFor(q.type).filter(d => q.docs[d.key]).length : 0;
    Object.assign(q, { type: r.type, districtId: r.districtId, summary: r.summary, estimate: r.estimate, gap: r.gap || 0, letter: r.letter, form: r.form || null, docs: Object.assign({}, r.docs), inspect: r.inspect || null, pm: r.pm || '' });
    if (docsFor(q.type).filter(d => q.docs[d.key]).length !== had && !r.log) docLog(q, by || 'مقيّم');
    if (q.inspect && q.inspect.by && !q.inspected) { q.inspected = true; if (!r.log) q.log.push({ at: now, by: q.inspect.by, t: 'سُجّلت معاينة المبنى' }); }
    return q;
  }
  /* المقيّم يرسل، واللجنة تقرر أو تعيد. ومن يقرر غير من قيّم */
  const reqStep = (id, o, sent) => { const q = state.requests.find(x => x.id === id), no = (error, field) => ({ ok: false, error, field }); return !q ? no('الطلب غير موجود.') : q.decisionId ? no('صدر قرار اللجنة في هذا الطلب.') : sent && !q.sent ? no('الطلب ليس عند اللجنة.') : !sent && q.sent ? no('الطلب عند اللجنة بالفعل.') : { ok: true, q, by: person((o || {}).by), no }; };
  function sendRequest(id, o) {
    const s = reqStep(id, o, false); if (!s.ok) return s; if (s.by.length < 2) return s.no('اكتب اسم المقيّم.', 'by');
    const at = new Date().toISOString(), L = docsFor(s.q.type);
    s.q.sent = { by: s.by, at, note: String(o.note || '').trim().slice(0, 300) }; s.q.back = null;
    s.q.log.push({ at, by: s.by, t: `أُرسل إلى اللجنة، والمستندات ${L.filter(d => s.q.docs[d.key]).length} من ${L.length}` }); log('إرسال طلب إلى اللجنة', `${reqName(id)}: ${s.q.summary}`, s.by, at); return { ok: true, request: s.q };
  }
  function returnRequest(id, o) {
    const s = reqStep(id, o, true); if (!s.ok) return s; const why = String(o.why || '').trim().slice(0, 300);
    if (why.length < 5) return s.no('اكتب المطلوب من المقيّم.', 'why'); if (s.by.length < 2) return s.no('أدخل اسم عضو اللجنة.', 'by'); if (sameName(s.by, s.q.sent.by)) return s.no('من يراجع الطلب غير من قيّم العقار.', 'by');
    const at = new Date().toISOString(); s.q.back = { by: s.by, at, why }; s.q.sent = null;
    s.q.log.push({ at, by: s.by, t: 'أعادته اللجنة للمقيّم: ' + why }); log('إعادة طلب إلى المقيّم', `${reqName(id)}: ${why}`, s.by, at); return { ok: true, request: s.q };
  }
  function decideRequest(id, dec) {
    const s = reqStep(id, dec, true); if (!s.ok) return s; if (s.by.length < 2) return s.no('أدخل اسم عضو اللجنة الذي أخذ القرار.', 'by'); if (sameName(s.by, s.q.sent.by)) return s.no('من يقرر غير من قيّم العقار. اكتب اسم عضو اللجنة.', 'by');
    if (!(dec.approved > 0)) return s.no('أدخل القيمة المعتمدة كرقم أكبر من صفر.', 'approved');
    const d = addDecision(Object.assign({}, dec, { by: s.by })); linkDecision(id, d); return { ok: true, decision: d };
  }
  const reqOf = d => state.requests.find(x => x.decisionId === d.id) || null;
  const reqName = id => { const q = state.requests.find(x => x.id === id || x.decisionId === id); return q ? 'طلب ' + q.id.slice(1) : 'قرار ' + String(id).slice(1); };   // الرموز T وD داخلية للربط، ولا تظهر للموظف
  function setDoc(reqId, key, on, by) { const q = state.requests.find(x => x.id === reqId); if (!q) return null; q.docs[key] = !!on; docLog(q, by || 'مقيّم'); return q; }
  // قرارات قديمة حُفظت قبل وجود قائمة الطلبات: لكل منها طلب مثل غيره
  function adoptDecisions() { state.decisions.slice().reverse().forEach(d => { if (!reqOf(d)) saveRequest({ type: d.type, districtId: d.districtId, summary: d.summary, estimate: d.estimate, form: d.form, at: d.at, decisionId: d.id, user: d.user, log: [] }, d.by); }); }
  // للنسخة التجريبية فقط: يمسح الطلب وقراره، ويبقى سطر بذلك في السجل
  function removeRequest(reqId, by, old) {
    const q = old || state.requests.find(x => x.id === reqId); if (!q) return null;
    const r = old || { id: q.id, decisionId: q.decisionId, summary: q.summary, at: new Date().toISOString(), by: by || 'مقيّم' };
    if (!old) { state.requests = state.requests.filter(x => x !== q); state.decisions = state.decisions.filter(d => d.id !== q.decisionId); }
    state.removed.push(r); log('مسح طلب تجريبي', `طلب ${r.id.slice(1)}: ${r.summary}`, r.by, r.at); return r;
  }
  const agreed = d => Math.abs((d.first || d).approved / d.estimate - 1) < 5e-4;
  const outcomeAr = d => agreed(d) ? 'اللجنة وافقت على التقدير' : 'اللجنة عدّلت القيمة';
  function linkDecision(reqId, dec) { const q = state.requests.find(x => x.id === reqId); if (q) { q.decisionId = dec.id; q.log.push({ at: dec.at, by: dec.by, t: 'صدر قرار اللجنة' }); } return q; }
  function workList(forCommittee) {   // الترتيب حسب من يفتح القائمة: ما ينتظره هو أولًا
    const st = (q, d) => d ? (!d.objection ? 'decided' : d.objection.status === 'open' ? 'objection' : 'final') : q.sent ? 'sent' : q.back ? 'back' : 'draft';
    const L = state.requests.map(q => ({ q, d: state.decisions.find(d => d.id === q.decisionId) || null })), used = new Set(L.map(x => x.d && x.d.id)); state.decisions.forEach(d => { if (!used.has(d.id)) L.push({ q: null, d }); });
    const rank = forCommittee ? { objection: 0, sent: 1, back: 2, draft: 3, decided: 4, final: 5 } : { back: 0, objection: 1, draft: 2, sent: 3, decided: 4, final: 5 };
    return L.map(({ q, d }) => { const b = q || d, docs = docsFor(b.type), s = st(q, d); return { id: q ? q.id : d.id, reqId: q && q.id, decisionId: d && d.id, type: b.type, districtId: b.districtId, summary: b.summary, at: b.at, by: b.by, estimate: d ? d.estimate : q.estimate, approved: d ? d.approved : null, status: s, statusAr: s === 'decided' ? outcomeAr(d) : REQ_ST[s], missing: q ? docs.filter(x => !q.docs[x.key]).map(x => x.ar) : [], due: s === 'objection' ? d.objection.due : null, docs: q ? [docs.filter(x => q.docs[x.key]).length, docs.length] : null, watch: !d && q && (q.letter === 'D' ? 'الموثوقية ضعيفة' : q.gap >= .22 ? `فرق ${Math.round(q.gap * 100)}% بين النموذج والعقارات المشابهة` : '') || '', log: q ? q.log : [], d, q }; })
      .sort((a, b) => rank[a.status] - rank[b.status] || (a.status === 'objection' ? (a.due < b.due ? -1 : 1) : a.status === 'sent' ? (b.q.letter === 'D') - (a.q.letter === 'D') || b.q.gap - a.q.gap : a.at < b.at ? 1 : -1));
  }
  function log(action, detail, by, at) { const e = { id: 'A' + (state.audit.length + 1), at: at || new Date().toISOString(), by: by || 'النظام', action, detail }; state.audit.unshift(e); return e; }
  function addDecision(d) {
    const dec = { id: /^D\d+$/.test(d.id || '') && !decOf(d.id) ? d.id : nextId('D', state.decisions), at: d.at || new Date().toISOString(), by: d.by || 'مقيّم', recordedBy: d.recordedBy || null, type: d.type, districtId: d.districtId, summary: d.summary || '', rawEstimate: d.rawEstimate, estimate: d.estimate, approved: d.approved, reason: d.reason || '', notes: d.notes || '', reference: d.reference > 0 ? +d.reference : null, refSnap: d.refSnap || null, form: d.form || null, first: d.first || null, objection: d.objection || null, user: !!d.user };
    state.decisions.unshift(dec);
    const diff = (dec.approved / dec.estimate - 1) * 100;
    log(Math.abs(diff) < .5 ? 'اعتماد التقدير دون تعديل' : 'اعتماد قيمة معدّلة', `${TYPES[dec.type].ar} — ${D[dec.districtId].ar}: ${Math.round(dec.approved).toLocaleString('en-US')} جنيه (${diff >= 0 ? '+' : ''}${diff.toFixed(1)}% عن التقدير). السبب: ${dec.reason}`, dec.by, dec.at);
    return dec;
  }

  /* ---------- الاعتراض وإعادة النظر ----------
     الأسباب من دليل دبي للتقييم العقاري 2025، الفصل السابع. المواعيد من قانون الضريبة على العقارات المبنية بعد تعديله بالقانون 3 لسنة 2026:
     60 يومًا للاعتراض من الإخطار (م 16)، و30 يومًا لقرار اللجنة وهو نهائي (م 17)، ولا يجمع أحد بين لجنة التقدير ولجنة الطعن (م 17). */
  const OBJ_REASONS = { error: 'خطأ في بيانات العقار أو في التقرير', newdata: 'ظهور بيانات أو مستندات جديدة', legal: 'تغيّر الوضع القانوني للعقار', value: 'اعتراض على القيمة نفسها' };
  const OBJ_DAYS = { file: 60, decide: 30 };
  const dayOf = s => { const d = s ? new Date(s) : new Date(); return isNaN(d) ? '' : new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const plusDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
  const isDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s));
  const person = s => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  const decOf = id => state.decisions.find(x => x.id === id);
  function addObjection(id, o) {
    const d = decOf(id), no = (error, field) => ({ ok: false, error, field }), today = dayOf(); o = o || {};
    if (!d) return no('القرار غير موجود.');
    if (d.objection) return no(d.objection.status === 'open' ? 'على هذا القرار اعتراض قيد المراجعة.' : 'صدر قرار نهائي في اعتراض سابق على هذه القيمة.');
    if (!OBJ_REASONS[o.reason]) return no('اختر سبب الاعتراض.', 'reason');
    const details = String(o.details || '').trim().slice(0, 600); if (details.length < 5) return no('اكتب تفاصيل الاعتراض.', 'details');
    const claimed = o.claimed === '' || o.claimed == null ? null : +o.claimed; if (claimed !== null && !(claimed > 0)) return no('القيمة المطلوبة رقم أكبر من صفر، أو اتركها فارغة.', 'claimed');
    if (!isDay(o.notifiedAt)) return no('أدخل تاريخ إخطار صاحب العقار بالقيمة.', 'notified');
    if (o.notifiedAt < dayOf(d.at) || o.notifiedAt > today) return no('تاريخ الإخطار يكون بين تاريخ القرار واليوم.', 'notified');
    const rec = o.receivedAt || today; if (!isDay(rec) || rec < o.notifiedAt || rec > today) return no('تاريخ تقديم الاعتراض يكون بين تاريخ الإخطار واليوم.', 'received');
    const by = person(o.by); if (by.length < 2) return no('اكتب اسم الموظف الذي سجّل الاعتراض.', 'by');
    const last = plusDays(o.notifiedAt, OBJ_DAYS.file);
    d.objection = { status: 'open', reason: o.reason, reasonAr: OBJ_REASONS[o.reason], details, docs: String(o.docs || '').trim().slice(0, 200), claimed, notifiedAt: o.notifiedAt, receivedAt: rec, lastDay: last, late: rec > last, due: plusDays(rec, OBJ_DAYS.decide), by, at: new Date().toISOString(), re: null, result: null };
    log('تسجيل اعتراض', `${reqName(id)}: ${OBJ_REASONS[o.reason]}`, by);
    return { ok: true, decision: d };
  }
  function resolveObjection(id, r) {
    const d = decOf(id), no = (error, field) => ({ ok: false, error, field }); r = r || {};
    if (!d || !d.objection) return no('لا يوجد اعتراض على هذا القرار.');
    const o = d.objection; if (o.status !== 'open') return no('القرار في هذا الاعتراض نهائي ولا يُعدَّل.');
    if (r.outcome !== 'upheld' && r.outcome !== 'amended') return no('اختر: القيمة كما هي، أو تعديلها.');
    const value = r.outcome === 'amended' ? +r.value : d.approved; if (!(value > 0)) return no('أدخل القيمة الجديدة كرقم أكبر من صفر.', 'value');
    if (r.outcome === 'amended' && Math.abs(value / d.approved - 1) < 1e-6) return no('القيمة الجديدة هي القيمة نفسها. غيّرها، أو اختر «القيمة كما هي».', 'value');
    const reason = String(r.reason || '').trim().slice(0, 600); if (reason.length < 5) return no('اكتب سبب القرار.', 'why');
    const by = person(r.by); if (by.length < 2) return no('اكتب اسم رئيس لجنة المراجعة.', 'judge');
    if (sameName(by, o.by)) return no('من يقرر في الاعتراض غير من سجّله.', 'judge');
    if (sameName(by, d.by)) return no('من يقرر في الاعتراض غير من أخذ القرار الأول.', 'judge');
    const at = new Date().toISOString(), old = d.approved;
    if (r.outcome === 'amended') { d.first = { approved: d.approved, reason: d.reason, notes: d.notes, at: d.at, by: d.by }; d.approved = value; }
    o.status = r.outcome; o.result = { value, reason, by, at }; delete o.fresh;
    log(r.outcome === 'amended' ? 'تعديل قيمة بعد اعتراض' : 'الإبقاء على القيمة بعد اعتراض', `${reqName(id)}: ${Math.round(old).toLocaleString('en-US')}${r.outcome === 'amended' ? ' ← ' + Math.round(value).toLocaleString('en-US') : ''} جنيه. السبب: ${reason}`, by);
    return { ok: true, decision: d };
  }
  const objectionOut = d => { const o = Object.assign({ decisionId: d.id, property: d.summary, estimate: d.estimate, firstValue: (d.first || d).approved, currentValue: d.approved }, d.objection); delete o.fresh; if (o.re) o.re = { estimate: o.re.estimate, summary: o.re.summary, changes: o.re.changes }; return o; };

  /* ==================== الجداول المرجعية ====================
     القيمة المرجعية = (نصيب الأرض + تكلفة البناء اليوم − الإهلاك) + التكاليف غير المباشرة والربح، ثم تعديل الإطلالة.
     قاعدة واحدة: لا يدخل الحساب رقم بلا مصدر وتاريخ، وما لم نجد له مصدرًا صالحًا يبقى «ناقصًا». */
  const REF_GROUPS = [
    { id: 'pay', ar: 'تحويل التقسيط إلى كاش', sub: 'المعدل الذي يحوّل سعر التقسيط إلى ما يساويه كاش اليوم. يدخل في القيمة السوقية، وتغييره يعيد حساب كل الأسعار.' },
    { id: 'land', ar: 'سعر الأرض السكنية', sub: 'سعر متر الأرض السكنية في كل مدينة، من طرح أو مزاد رسمي.' },
    { id: 'build', ar: 'تكلفة البناء', sub: 'تكلفة متر المباني اليوم شاملة الهيكل والتشطيب، من مناقصة أو مقايسة معتمدة.' },
    { id: 'life', ar: 'العمر والإهلاك', sub: 'نسبة الإهلاك = عمر المبنى ÷ عمره الكلي المتوقع، ثم تُعدَّل حسب حالته. تُخصم من المبنى فقط، لا من الأرض.' },
    { id: 'adj', ar: 'نسب التعديل', sub: 'نسب يحددها خبير تقييم معتمد أو جهة رسمية.' },
    { id: 'qty', ar: 'كميات مواد البناء في المتر', sub: 'من مقايسة معتمدة. بها يُحسب أثر نشرة مواد البناء على تكلفة البناء.' }
  ];
  const REFS = {}, REF_SEED = {};
  const LAND_HINT = { rnc: ['طرح هيئة المجتمعات العمرانية في أكتوبر 2026 فيه أرض إدارية (46,495) وتجارية (58,350) وليس فيه أرض سكنية.', 'https://www.aleqaria.com.eg/post/details/353763/%D9%82%D8%B7%D8%B9-%D8%A3%D8%B1%D8%A7%D8%B6%D9%8A-%D8%A7%D9%84%D8%A5%D8%B3%D9%83%D8%A7%D9%86-11669'] };
  const BUILD_HINT = ['قرار وزير الإسكان 773 لسنة 2025 يحدد 1,400 جنيه للمتر، لكنه لحساب تأمين التراخيص لا لتكلفة البناء الفعلية.', 'https://maskngate.com/11/'];
  // أرقام منشورة على الإنترنت كما يسمح دليل المسار. النطاق المنشور يُؤخذ منتصفه، ويُذكر النطاق في الملاحظة
  const BW = 'https://www.aleqaria.com.eg/post/details/349840/%D9%82%D8%B7%D8%B9-%D8%A3%D8%B1%D8%A7%D8%B6%D9%8A-%D8%A7%D9%84%D8%A5%D8%B3%D9%83%D8%A7%D9%86-09623', AM = 'https://almaal.org/house-construction-cost';
  const LAND_SEED = { rnc: [23455, 25800], rsz: [22280, 25005], roc: [9475, 15000] }, BUILD_SEED = { 0: [4500, 7000, 'هيكل خرساني'], 2: [10000, 13000, 'تسليم مفتاح متوسط'], 3: [13000, 19000, 'تسليم مفتاح فاخر'] };
  // سعر كل مكان من كراسة الشروط نفسها (صفحة 10)، وسعر الامتداد الجنوبي من طرح سبتمبر
  const BK = { source: 'كراسة شروط بيت الوطن، المرحلة 11، صفحة 10، نقلًا عن موقع صدى البلد', url: 'https://www.elbalad.news/7013264', date: '2026-06-22' };
  const LAND_PLACES = [['rnc', 'الحي الرابع', 25800, BK], ['rnc', 'الامتداد الجنوبي', 23455, { source: 'وزارة الإسكان: طرح أراضي بيت الوطن، نقلًا عن موقع العقارية', url: BW, date: '2026-09-12' }], ['roc', 'الحزام الأخضر', 9475, BK], ['rsz', 'توسعات المدينة القرار 77', 21280, BK], ['rsz', 'الحي 13 المجاورة 6', 23620, BK], ['rsz', 'الحي 11 المجاورة 2', 25005, BK], ['nco', 'العلمين الجديدة، بالقرب من الأكاديمية', 13020, BK]];
  const LAND_BASIS = ['طرح حكومي', 'مزاد علني', 'بيع مسجّل', 'تقييم خبير معتمد'], LOC = { land: 'سعر الأرض السكنية في ', far: 'نسبة المباني إلى الأرض في ' };
  // رقم يخص مكانًا داخل مدينة: ينسخ وصف رقم المدينة، ولا يُضاف إلى القائمة إلا عند حفظ قيمة له
  const locRow = key => { const m = /^(land|far):([a-z]+):(.+)$/.exec(String(key)), c = m && REFS[m[1] + ':' + m[2]], place = m && m[3].trim().replace(/\s+/g, ' ').slice(0, 80); return c && place ? Object.assign({}, c, { key, place, ar: place, need: LOC[m[1]] + place + '، ' + c.cityAr, value: null, source: '', url: '', date: '', by: '', enteredBy: '', approvedAt: '', status: 'missing', hint: '', hintUrl: '', basis: '', flag: '', proof: null, user: false, seen: false }) : null; };
  /* أسعار سابقة لكل شهر: المفتاح هو مفتاح الرقم ثم @ ثم الشهر. السعر الحالي يبقى في REFS، وما قبله هنا */
  const HIST = {}, HSEED = {}, isPrice = r => !!r && (r.group === 'land' || r.group === 'build'), ymOf = d => String(d).slice(0, 7), AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], ymAr = m => AR_MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
  const OLD_KEY = /^(.+)@(20\d\d-\d\d)$/, rowOf = key => REFS[key] || HIST[key], histRow = (r, base, ym) => Object.assign({}, r, { key: base + '@' + ym, base, old: ym, need: (REFS[base] || locRow(base) || r).need + '، سعر ' + ymAr(ym) });
  // أحدث سعر تاريخه في الشهر المطلوب أو قبله. بلا شهر: السعر الحالي
  const priceAt = (key, ym) => { if (!ym) return REFS[key] && REFS[key].status !== 'missing' ? REFS[key] : null; const L = Object.values(HIST).filter(r => r.base === key).concat(REFS[key] || []).filter(r => r.status !== 'missing' && ymOf(r.date) <= ym); return L.length ? L.reduce((a, b) => b.date > a.date ? b : a) : null; };
  const rangeTxt = x => x[0].toLocaleString('en-US') + ' إلى ' + x[1].toLocaleString('en-US');
  (function seedRefs() {
    const add = r => { const x = Object.assign({ kind: 'num', value: null, source: '', url: '', date: '', by: '', enteredBy: '', approvedAt: '', status: 'missing', hint: '', hintUrl: '', optional: false, user: false, seen: false, flag: '', proof: null }, r); REFS[x.key] = x; REF_SEED[x.key] = Object.assign({}, x); };
    add({ key: 'rate', group: 'pay', kind: 'pct', ar: 'سعر الائتمان والخصم من البنك المركزي', need: 'معدل تحويل التقسيط إلى كاش', unit: '% سنويًا', min: 0, max: 100, value: 20.5, proof: [['سعر الائتمان والخصم في المصدر (%)', 20.5]], status: 'review', date: '2026-12-13', source: 'أسعار البنك المركزي المصري، نقلًا عن موقع بنوك 24', url: 'https://www.bnok24.com/2026/12/%D8%A7%D9%84%D8%A8%D9%86%D9%83-%D8%A7%D9%84%D9%85%D8%B1%D9%83%D8%B2%D9%8A-%D9%8A%D8%AD%D8%B3%D9%85-%D9%85%D8%B5%D9%8A%D8%B1-%D8%A7%D9%84%D9%81%D8%A7%D8%A6%D8%AF%D8%A9-%D8%A7%D9%84%D8%AE%D9%85%D9%8A/', hint: 'الإيداع 20% والإقراض 21%. يجتمع البنك المركزي يوم 17 ديسمبر 2026، فراجع الرقم بعده.' });
    for (const c of CITY_RAW) { const h = LAND_HINT[c[0]] || []; add({ key: 'land:' + c[0], group: 'land', ar: c[2], need: 'سعر الأرض السكنية في ' + c[2], unit: 'جنيه/م² أرض', min: 100, max: 2e6, cityId: c[0], cityAr: c[2], place: '', basis: '', hint: h[0] || '', hintUrl: h[1] || '' });
      const s = LAND_SEED[c[0]]; if (s) Object.assign(REFS['land:' + c[0]], { value: (s[0] + s[1]) / 2, basis: 'طرح حكومي', proof: [['أقل سعر للمتر في المصدر', s[0]], ['أعلى سعر للمتر في المصدر', s[1]]], status: 'review', date: '2026-09-12', source: 'وزارة الإسكان: طرح أراضي بيت الوطن، نقلًا عن موقع العقارية', url: BW, hint: `منتصف النطاق المنشور (${rangeTxt(s)}). سعر طرح رسمي، وقد يقل عن سعر السوق.`, hintUrl: '' }); REF_SEED['land:' + c[0]] = Object.assign({}, REFS['land:' + c[0]]);
      add({ key: 'far:' + c[0], group: 'adj', ar: c[2], need: LOC.far + c[2], unit: 'مرة', min: .2, max: 40, cityId: c[0], cityAr: c[2], place: '' }); }
    for (const [id, pl, v, src] of LAND_PLACES) { const k = 'land:' + id + ':' + pl; REFS[k] = Object.assign(locRow(k), src, { value: v, basis: 'طرح حكومي', status: 'review', hint: 'سعر طرح رسمي للمصريين بالخارج، وقد يختلف عن سعر السوق.' }); REF_SEED[k] = Object.assign({}, REFS[k]); }
    FINISH.forEach((f, i) => add({ key: 'build:' + i, group: 'build', ar: f, need: 'تكلفة البناء (' + f + ')', unit: 'جنيه/م² مبانٍ', min: 500, max: 5e5, hint: '', hintUrl: '' }));
    for (const i in BUILD_SEED) { const s = BUILD_SEED[i], k = 'build:' + i; Object.assign(REFS[k], { value: (s[0] + s[1]) / 2, proof: [['أقل تكلفة للمتر في المصدر', s[0]], ['أعلى تكلفة للمتر في المصدر', s[1]]], status: 'review', date: '2026-12-16', seen: true, source: 'موقع صناع المال: تقدير تكلفة البناء 2026', url: AM, hint: `منتصف النطاق المنشور لـ«${s[2]}» (${rangeTxt(s)}). تقدير الموقع نفسه وليس رقمًا رسميًا.${+i === 2 ? ' ' + BUILD_HINT[0] : ''}`, hintUrl: +i === 2 ? BUILD_HINT[1] : '' }); REF_SEED[k] = Object.assign({}, REFS[k]); }
    // أسعار سابقة منشورة: أرض بيت الوطن المرحلة 10، وتكلفة البناء في أكتوبر 2025
    const V1 = 'https://www.vetogate.com/5340429', SM = 'https://www.smskbox.com/2025/10/taklefa-binaa-masr.html', old = (base, r) => { const ym = ymOf(r.date), x = histRow(Object.assign({}, REFS[base], { status: 'review', by: '', enteredBy: '', approvedAt: '', flag: '', user: false, seen: false, hintUrl: '', proof: null }, r), base, ym); HIST[x.key] = x; HSEED[x.key] = Object.assign({}, x); };
    for (const [id, v] of [['rnc', 13350], ['roc', 12240], ['rsz', 12435]]) old('land:' + id, { value: v, basis: 'طرح حكومي', date: '2025-02-03', source: 'أسعار أراضي بيت الوطن، المرحلة 10، نقلًا عن موقع فيتو', url: V1, hint: 'سعر المدينة في المرحلة 10، والسعر الحالي من المرحلة 11. القطع مختلفة.' + (id === 'rsz' ? ' موقع بصراحة ذكر 12,430.' : '') });
    for (const [i, a, b, t] of [[0, 3500, 5500, 'الهيكل الخرساني'], [2, 6500, 10000, 'الهيكل مع تشطيب لوكس (3,500 + 3,000 إلى 5,500 + 4,500)'], [3, 8500, 13500, 'الهيكل مع تشطيب سوبر لوكس (3,500 + 5,000 إلى 5,500 + 8,000). المصدر يقول إن التشطيب قد يزيد على 8,000']]) old('build:' + i, { value: (a + b) / 2, proof: [['أقل تكلفة للمتر: ' + t.split(' (')[0], a], ['أعلى تكلفة للمتر: ' + t.split(' (')[0], b]], date: '2025-10-21', source: 'موقع أدوات فيصل المجانية: تكلفة البناء، أكتوبر 2025', url: SM, hint: 'منتصف النطاق: ' + t + '. تقدير الموقع نفسه وليس رقمًا رسميًا.' + (i ? ' وحاسبة الصفحة نفسها تكتب للتشطيب رقمًا أقل.' : '') });
    // كميات مواد البناء في المتر: من مقايسة معتمدة فقط. بها يُحسب أثر نشرة الأسعار على تكلفة البناء
    for (const m of MATS.items) add({ key: 'qty:' + m.id, group: 'qty', ar: m.ar, need: 'كمية ' + m.ar + ' في متر البناء', unit: m.unit + ' لكل م² مبانٍ', min: 0, max: 1e4, optional: true });
    add({ key: 'life', group: 'life', ar: 'العمر الكلي المتوقع للمبنى الخرساني', need: 'العمر الكلي المتوقع للمبنى', unit: 'سنة', min: 10, max: 200, value: 50, status: 'review', date: '2026-12-16', seen: true, source: 'الكود الأوروبي EN 1990: العمر التصميمي للمباني المعتادة', url: 'https://www.designingbuildings.co.uk/wiki/Design_life', hint: 'رئيس شعبة الهندسة المدنية بنقابة المهندسين المصرية يرى أنه لا يقل عن 100 سنة، أي نصف الخصم تقريبًا. يحتاج قرار خبير.', hintUrl: 'https://www.youm7.com/story/2018/10/20/x/3996634' });
    add({ key: 'cond', group: 'life', kind: 'table', ar: 'تعديل الإهلاك حسب حالة المبنى', need: 'جدول حالة المبنى', unit: 'حسب العمر', status: 'review', date: '2026-12-16', seen: true, source: 'جدول إهلاك المساكن الرسمي لولاية إنديانا (B-3)', url: 'https://www.in.gov/dlgf/files/2021-assessment-guidelines/Appendix-B.pdf', hint: 'جدول أمريكي. نأخذ منه نسبة الحالة الممتازة أو السيئة إلى المتوسطة عند العمر نفسه، حتى يتوافر جدول مصري.' });
    add({ key: 'fees', group: 'adj', kind: 'pct', ar: 'التكاليف غير المباشرة (رسوم وتصميم وتمويل)', need: 'نسبة التكاليف غير المباشرة', unit: '%', min: 0, max: 100, hint: 'معيار التقييم الدولي IVS 105 يوجب إدخالها ولا يحدد نسبة.' });
    add({ key: 'profit', group: 'adj', kind: 'pct', ar: 'ربح المطور', need: 'نسبة ربح المطور', unit: '% من التكلفة', min: 0, max: 100, value: 34.4, proof: [['هامش مجمل الربح في المصدر (%)', 25.6]], status: 'review', date: '2026-11-15', source: 'نتائج قطاع التطوير العقاري لمجموعة طلعت مصطفى، 9 أشهر 2026', url: 'http://www.fintechgate.net/257519', hint: 'المنشور هامش مجمل ربح 25.6% من الإيراد، ويساوي 34.4% فوق التكلفة (25.6 ÷ 74.4). شركة واحدة كبيرة لا متوسط السوق.' });
    [['garden', 'إطلالة على حديقة أو مساحة خضراء'], ['nile', 'إطلالة على النيل'], ['sea', 'إطلالة على البحر']].forEach(x => add({ key: 'view:' + x[0], group: 'adj', kind: 'pct', ar: x[1], need: x[1], unit: '%', min: -50, max: 200, optional: true, hint: 'اختياري. بلا مصدر لا تُعدَّل القيمة.' }));
  })();
  const rateNow = () => REFS.rate.value / 100;
  const refHas = k => REFS[k] && REFS[k].status !== 'missing';
  const blankOld = key => { const m = OLD_KEY.exec(key), b = REFS[m[1]] || locRow(m[1]); return isPrice(b) ? histRow(Object.assign({}, b, { value: null, source: '', url: '', date: '', by: '', enteredBy: '', approvedAt: '', status: 'missing', hint: '', hintUrl: '', flag: '', proof: null, user: false, seen: false }), m[1], m[2]) : null; };
  const refAt = key => rowOf(key) ? Object.assign({}, rowOf(key)) : OLD_KEY.test(key) ? blankOld(key) : locRow(key);
  const refPlaces = (cityId, withLand) => { const L = Object.values(REFS).filter(r => r.place && r.cityId === cityId && r.status !== 'missing' && (!withLand || r.group === 'land')).map(r => r.place); return Array.from(new Set(withLand ? L : L.concat(D[cityId].zones.map(z => z.ar), points().filter(p => p.cityId === cityId && p.place).map(p => p.place)))).filter(x => kNorm(x) !== kNorm(D[cityId].ar)).sort((a, b) => a.localeCompare(b, 'ar')); };
  // اسم المكان نفسه بكتابة مختلفة لا يصنع مكانًا ثانيًا
  const refKey = (group, cityId, place) => { const p = String(place || '').trim().replace(/\s+/g, ' ').slice(0, 80); if (!p || kNorm(p) === kNorm(D[cityId].ar)) return group + ':' + cityId; return group + ':' + cityId + ':' + (refPlaces(cityId).find(x => kNorm(x) === kNorm(p)) || p); };
  // فحص تلقائي: الرقم البعيد جدًا غالبًا صفر زائد أو وحدة خطأ. حد الضعف والنصف اختيار تصميم
  function refCheck(key, value) {
    const r = refAt(key), v = +value; if (!r || r.kind === 'table' || !(v > 0)) return '';
    const t = key.split(':')[0]; if (t === 'qty' && !(r.value > 0)) return '';
    const all = Object.values(REFS).filter(x => x.key.split(':')[0] === t && x.key !== key && x.status !== 'missing' && x.value > 0), own = t === 'land' || t === 'far' ? all.filter(x => x.cityId === r.cityId) : [];
    if (t === 'view') return '';
    const L = r.value > 0 ? [r] : own.length ? own : all; if (!L.length) return '';
    const hi = L.reduce((a, b) => b.value > a.value ? b : a), lo = L.reduce((a, b) => b.value < a.value ? b : a), nm = x => (r.value > 0 ? 'الرقم الموجود الآن' : x.need) + ' (' + x.value.toLocaleString('en-US') + ')';
    return v > hi.value * 2 ? 'الرقم أكبر من ضعف ' + nm(hi) + '.' : v < lo.value / 2 ? 'الرقم أقل من نصف ' + nm(lo) + '.' : '';
  }
  const refRows = withOld => Object.values(REFS).concat(withOld ? Object.values(HIST).sort((a, b) => a.key < b.key ? -1 : 1) : []).map(r => Object.assign({}, r));
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // من يُدخل الرقم لا يعتمده: الحفظ دائمًا «ينتظر الاعتماد»، والاعتماد خطوة منفصلة باسم آخر. لا يوجد تسجيل دخول بعد، فالفصل بالاسم فقط
  const sameName = (a, b) => { const n = t => String(t).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, '').toLowerCase(); return n(a) === n(b); };
  // ما يكتبه من يعتمد: القيمة كما هي في المصدر، أو طرفا النطاق لو المصدر نشر نطاقًا
  const proofOf = r => r.kind === 'table' ? [] : r.proof || [['القيمة كما هي في المصدر (' + r.unit + ')', r.value]], refProof = key => proofOf(refAt(key)).map(p => p[0]);
  function approveRef(key, x) {
    const r = rowOf(key), by = String((x && x.by) || '').trim().replace(/\s+/g, ' ').slice(0, 200), at = String((x && x.at) || ''); if (!r) return { ok: false, errors: ['رقم مرجعي غير معروف.'] };
    if (r.status !== 'review') return { ok: false, errors: [r.status === 'missing' ? 'لا يوجد رقم لاعتماده.' : 'الرقم معتمد بالفعل.'] };
    if (by.length < 3) return { ok: false, errors: ['اكتب اسم من يعتمد الرقم من اللجنة.'] };
    if (r.enteredBy && sameName(by, r.enteredBy)) return { ok: false, errors: ['من أدخل الرقم لا يعتمده. يلزم اسم شخص آخر من اللجنة.'] };
    // إدخال مزدوج: لا يُعتمد الرقم إلا إذا كتبه شخص ثانٍ من المصدر وتطابق. trust لاسترجاع المحفوظ فقط
    if (!x.trust) {
      const P0 = proofOf(r), got = x.values == null ? [] : [].concat(x.values);
      if (P0.some((p, i) => got[i] == null || String(got[i]).trim() === '')) return { ok: false, errors: ['اكتب الرقم كما تراه في المصدر.'] };
      if (P0.some((p, i) => !(Math.abs(kNum(got[i]) - p[1]) <= Math.abs(p[1]) * .0005 + 1e-9))) return { ok: false, mismatch: true, errors: ['ما كتبته لا يطابق الرقم المُدخل. راجع المصدر. لو المُدخل خطأ، ألغِ واضغط «عدّل».'] };
    }
    Object.assign(r, { status: 'approved', by, approvedAt: /^\d{4}-\d{2}-\d{2}$/.test(at) && at <= today() ? at : today() });
    return { ok: true, row: Object.assign({}, r) };
  }
  const unapproveRef = key => { const r = rowOf(key); if (!r || r.status !== 'approved') return false; Object.assign(r, { status: 'review', by: '', approvedAt: '' }); return true; };
  function setRef(key, x) {
    const r = refAt(key), errors = []; x = x || {}; if (!r) return { ok: false, errors: ['رقم مرجعي غير معروف.'] };
    const val = r.kind === 'table' ? null : x.value === '' || x.value == null ? NaN : +x.value, s = k => String(x[k] == null ? '' : x[k]).trim().slice(0, k === 'url' ? 600 : 200);
    const source = s('source'), url = s('url'), date = s('date'), enteredBy = s('enteredBy').replace(/\s+/g, ' ');
    if (r.kind !== 'table' && !(val >= r.min && val <= r.max)) errors.push(`القيمة يجب أن تكون رقمًا بين ${r.min.toLocaleString('en-US')} و${r.max.toLocaleString('en-US')}.`);
    if (source.length < 3) errors.push('اكتب المصدر. لا يُحفظ رقم بلا مصدر.');
    if (url && !/^https?:\/\/[^\s"'<>]+$/i.test(url)) errors.push('الرابط يجب أن يبدأ بـ https:// أو http://.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) errors.push('أدخل تاريخ المصدر.'); else if (date > today()) errors.push('تاريخ المصدر لا يمكن أن يكون في المستقبل.');
    if (enteredBy.length < 3) errors.push('اكتب اسمك. من يُدخل الرقم لا يعتمده.');
    if (errors.length) return { ok: false, errors };
    const flag = r.kind === 'table' ? '' : refCheck(key, val); if (flag && !x.confirm) return { ok: false, confirm: true, errors: [flag + ' راجع عدد الأصفار والوحدة.'] };
    // السعر لا يُمحى عند التحديث: الأحدث يصبح الحالي، والأقدم يُحفظ بشهره
    const om = OLD_KEY.exec(key), base = om ? om[1] : key, cur = REFS[base], ym = ymOf(date); let archived = '';
    if (x.dry) return { ok: true, flag };
    if (om && cur && cur.status !== 'missing' && ym >= ymOf(cur.date)) return { ok: false, errors: ['هذا سعر سابق، فتاريخه يكون قبل السعر الحالي (' + ymAr(ymOf(cur.date)) + ').'] };
    const toOld = !!om || isPrice(cur) && cur.status !== 'missing' && ym < ymOf(cur.date);
    if (!toOld && isPrice(cur) && cur.status !== 'missing' && ym > ymOf(cur.date)) { const h = histRow(cur, base, ymOf(cur.date)); HIST[h.key] = h; archived = h.old; }
    if (toOld) { if (om) delete HIST[key]; Object.assign(r, histRow(Object.assign({}, r, { seen: false }), base, ym)); HIST[r.key] = r; } else REFS[key] = r;
    Object.assign(r, { flag, proof: Array.isArray(x.proof) ? x.proof : null, basis: LAND_BASIS.includes(x.basis) ? x.basis : '', hint: r.cityId ? String(x.hint || '').slice(0, 200) : r.hint, value: val, source, url, date, enteredBy, by: '', approvedAt: '', status: 'review', user: true, seen: r.seen && date === r.date });
    if (key === 'rate') rerate();
    return { ok: true, row: Object.assign({}, r), old: toOld, archived };
  }
  const resetRef = key => { if (OLD_KEY.test(key)) { delete HIST[key]; if (HSEED[key]) HIST[key] = Object.assign({}, HSEED[key]); return; }
    const sd = REF_SEED[key], dup = sd && sd.date && HIST[key + '@' + ymOf(sd.date)]; if (dup && !dup.user && !HSEED[dup.key]) delete HIST[dup.key];   // الرقم الأصلي يرجع حاليًا، فلا يبقى مكررًا في الأسعار السابقة
    if (!REF_SEED[key]) { if (REFS[key] && REFS[key].place) delete REFS[key]; return; } REFS[key] = Object.assign({}, REF_SEED[key]); if (key === 'rate') rerate(); };
  /* ---------- جدول أسعار الأراضي من الجهة: ملف أو ربط مباشر ----------
     كل سطر قطعة أو مكان. القطع المتعددة في المكان نفسه يؤخذ وسيطها. لا يُعتمد شيء تلقائيًا. */
  function landRows(rows, by) {
    const errors = [], G = {};
    for (const { line, c } of rows) {
      const ct = findCity(c.city), b = String(c.basis || ''), basis = /مزاد/.test(b) ? LAND_BASIS[1] : /طرح|تخصيص/.test(b) ? LAND_BASIS[0] : /خبير|تقييم/.test(b) ? LAND_BASIS[3] : /بيع|مسج/.test(b) ? LAND_BASIS[2] : '', v = kNum(c.price), d = String(c.date || '').trim(), g = kNorm(c.gov), url = /^https?:/i.test(String(c.url || '').trim()) ? String(c.url).trim().slice(0, 600) : '';
      const why = !ct ? 'المدينة غير معروفة' : !g ? 'المحافظة ناقصة' : g !== kNorm(ct.gov) ? 'المحافظة لا تطابق المدينة: ' + ct.ar + ' في ' + ct.gov : !(v >= 100 && v <= 2e6) ? 'سعر المتر ناقص أو غير منطقي' : !basis ? 'نوع السعر غير مفهوم. اكتب: ' + LAND_BASIS.join('، أو ') : !/^20\d\d-\d\d-\d\d$/.test(d) || isNaN(Date.parse(d)) ? 'اكتب التاريخ هكذا: 2026-11-01' : d > today() ? 'التاريخ في المستقبل' : String(c.source || '').trim().length < 3 ? 'المصدر ناقص' : '';
      if (why) { errors.push({ line, why }); continue; }
      const key = refKey('land', ct.id, c.place); (G[key] = G[key] || []).push({ v, basis, d, url, source: String(c.source).trim(), line });
    }
    let added = 0, dup = 0, plots = 0; const flagged = [];
    for (const key in G) {
      const L = G[key], v = L.map(x => x.v).sort((a, b) => a - b), val = median(v), last = L.reduce((a, b) => b.d > a.d ? b : a), old = refAt(key), source = Array.from(new Set(L.map(x => x.source))).join('، ').slice(0, 200), many = L.length > 1;
      if (old.status !== 'missing' && old.value === val && old.date === last.d && old.source === source) { dup++; continue; }
      const r = setRef(key, { value: val, source, date: last.d, url: last.url, basis: last.basis, enteredBy: by, confirm: true, hint: many ? 'وسيط ' + L.length + ' أسعار، من ' + v[0].toLocaleString('en-US') + ' إلى ' + v[v.length - 1].toLocaleString('en-US') + '.' : '', proof: many ? [['أقل سعر للمتر في الجدول لهذا المكان', v[0]], ['أعلى سعر للمتر في الجدول لهذا المكان', v[v.length - 1]]] : null });
      if (!r.ok) { errors.push({ line: L[0].line, why: r.errors[0] }); continue; }
      added++; plots += L.length; if (r.row.flag) flagged.push(r.row.need);
    }
    if (added) log('إضافة أسعار أراضٍ من جدول', 'أماكن: ' + added + '، أسطر: ' + plots, by);
    return { added, dup, plots, flagged, errors: errors.sort((a, b) => a.line - b.line) };
  }
  const addLand = (text, by) => { const t = parseTable(text, [['gov', /محافظة|governorate/i], ['city', /مدينة|city/i], ['place', /مكان|حي|منطقة|place|district/i], ['basis', /نوع|أساس|basis/i], ['url', /رابط|url|link/i], ['price', /سعر|price/i], ['date', /تاريخ|date/i], ['source', /مصدر|جهة|source/i]], ['gov', 'city', 'place', 'price', 'basis', 'date', 'source', 'url']), r = landRows(t.rows, by); r.errors = t.errors.concat(r.errors); return r; };
  const rerate = () => { RL.setRate(); evalCache = null; };

  /* جدول إنديانا B-3 (درجة C): نسبة الإهلاك حسب العمر والحالة. الأعمار 1–20 سنة بسنة، ثم فئات */
  const DEP_AGE = [25, 30, 35, 40, 45, 50, 60, 70, Infinity];
  const DEP = {
    excellent: [1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 7, 8, 9, 9, 10, 11, 12, 12, 13, 14, 15, 17, 19, 20, 22, 24, 25, 28, 30],
    average: [2, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30, 35, 40, 42, 45],
    poor: [5, 8, 10, 11, 12, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32, 36, 40, 45, 50, 55, 60, 65]
  };
  const COND = { excellent: 'ممتازة', average: 'عادية', poor: 'سيئة' };
  const VIEW_KEY = { 'حديقة أو مساحة خضراء': 'view:garden', 'النيل': 'view:nile', 'البحر': 'view:sea' };
  const depAt = (c, age) => DEP[c][age <= 20 ? age - 1 : 20 + DEP_AGE.findIndex(a => age <= a)];
  const condRatio = (c, age) => depAt(c, age) / depAt('average', age);   // إهلاك الحالة ÷ إهلاك الحالة العادية عند العمر نفسه
  const yearNow = () => new Date().getFullYear();
  const badYear = y => y !== '' && y != null && !(Number.isInteger(+y) && +y >= 1800 && +y <= yearNow());
  function reference(v, doc) {
    if (!v || !v.ok || v.type !== 'residential') return null;
    doc = doc || {}; const f = v.subject.f, need = [], ask = [], used = [], off = f.completion === 2;
    // at: شهر سابق. سعر الأرض والبناء يُؤخذان من ذلك الشهر أو ما قبله، وباقي الأرقام ليست أسعارًا فتبقى كما هي
    const ymAt = doc.at || '', rowAt = k => isPrice(REFS[k] || locRow(k)) ? priceAt(k, ymAt) : refHas(k) ? REFS[k] : null;
    const use = (k, req) => { const row = rowAt(k); if (row) { used.push(Object.assign({}, row)); return row; } if (req) need.push(Object.assign({}, REFS[k])); return null; };
    if (f.finish < 0) ask.push({ focus: 'f-finish', text: 'حدّد مستوى التشطيب' });
    const hasYear = doc.year !== '' && doc.year != null && !badYear(doc.year);
    if (!off && !hasYear) ask.push({ focus: 'f-dyear', text: 'أدخل سنة البناء' });
    if (!off && !COND[doc.cond]) ask.push({ focus: 'f-dcond', text: 'حدّد حالة المبنى' });
    // سعر المكان أولًا، ثم سعر المدينة كلها
    const at = t => { const id = t + ':' + v.district.id, L = [t === 'land' ? doc.land : '', v.sector, PARENT[v.sector]].filter(Boolean).map(p => refKey(t, v.district.id, p)); return L.find(k => k !== id && rowAt(k)) || id; };
    const land = use(at('land'), true), build = f.finish >= 0 ? use('build:' + f.finish, true) : null, far = use(at('far'), true), fees = use('fees', true), profit = use('profit', true);
    let dep = off ? { age: 0, pct: 0, off: true } : null;
    if (!off) {
      const life = use('life', true), cond = COND[doc.cond] ? (doc.cond === 'average' ? true : use('cond', true)) : null;
      if (life && cond && hasYear) { const age = yearNow() - +doc.year, base = Math.min(1, age / life.value), k = age < 1 ? 1 : condRatio(doc.cond, age); dep = { age, life: life.value, base, condRatio: k, pct: Math.min(1, base * k), cond: COND[doc.cond] }; }
    }
    const vk = VIEW_KEY[doc.view], view = vk ? use(vk, false) : null;
    const out = { ok: false, need, ask, used, dep, viewSkipped: !!vk && !view, status: used.length && used.every(r => r.status === 'approved') ? 'approved' : 'review' };
    if (need.length || ask.length || !dep) return out;
    const k = (1 + fees.value / 100) * (1 + profit.value / 100), L = land.value / far.value, B = build.value * (1 - dep.pct), w = view ? 1 + view.value / 100 : 1, ppu = (L + B) * k * w;
    return Object.assign(out, { ok: true, ppu, value: ppu * v.units, landShare: L, land: land.value, far: far.value, build: build.value, buildNet: B, fees: fees.value, profit: profit.value, view: view ? view.value : null, gap: ppu * v.units / v.market.value - 1, outside: ppu * v.units < v.market.low || ppu * v.units > v.market.high });
  }

  // أسعار منشورة لنفس المكان والنوع في شهور أقدم من بياناتنا. المكان أولًا ثم المدينة، والأحياء المتباعدة السعر بلا رقم للمدينة
  function oldMarket(v) {
    if (!v || !v.ok || v.type !== 'residential') return []; const cls = clsOfUnit(v.subject.f), now = ymOf(v.asOf), names = [v.sector, PARENT[v.sector]].filter(Boolean), g = {};
    for (const p of points()) if (p.cityId === v.district.id && p.month < now && p.n >= MAP_MIN.city && (p.cls === cls || p.cls === CHECK_CLS[cls])) (g[p.month + '|' + (p.portal || p.src)] = g[p.month + '|' + (p.portal || p.src)] || []).push(p);
    return Object.values(g).map(L => { const pick = c => { const K = L.filter(p => p.cls === c); return names.map(nm => K.find(p => p.place === nm)).find(Boolean) || (['rcr', 'rgz'].includes(v.district.id) ? null : K.find(p => !p.place)); }, p = pick(cls) || pick(CHECK_CLS[cls]); return p ? Object.assign({}, p, { value: p.med * v.units, low: p.lo ? p.lo * v.units : null, high: p.hi ? p.hi * v.units : null }) : null; }).filter(Boolean).sort((a, b) => a.month < b.month ? 1 : -1);
  }
  const priceMonths = (v, doc) => { const M = new Set(oldMarket(v).map(p => p.month)), f = v.subject.f, ids = ['land:' + v.district.id, 'build:' + f.finish].concat([doc && doc.land, v.sector, PARENT[v.sector]].filter(Boolean).map(p => refKey('land', v.district.id, p))); Object.values(HIST).forEach(r => { if (ids.includes(r.base)) M.add(r.old); }); return Array.from(M).filter(m => m < ymOf(v.asOf)).sort().reverse(); };

  /* ---------- مواد البناء: نشرة شهرية، وأثرها على تكلفة البناء ---------- */
  const matMonths = () => { const m = {}; m[MATS.month] = { month: MATS.month, src: MATS.src, links: MATS.links, published: MATS.published, p: {} }; m[MATS.prevMonth] = { month: MATS.prevMonth, src: MATS.src, links: MATS.links, p: {}, calc: {} }; MATS.items.forEach(x => { m[MATS.month].p[x.id] = x.p; m[MATS.prevMonth].p[x.id] = x.prev || x.p / (1 + x.y / 100); if (!x.prev) m[MATS.prevMonth].calc[x.id] = true; }); state.materials.forEach(x => { m[x.month] = Object.assign({ links: [] }, m[x.month], { month: x.month, src: x.src, url: x.url, by: x.by, user: true, p: Object.assign({}, (m[x.month] || {}).p, x.p), calc: {} }); }); return Object.values(m).sort((a, b) => a.month < b.month ? 1 : -1); };
  // يقرأ نص الخبر أو النشرة: بعد اسم كل مادة يأخذ أول رقم يليه «جنيه». الناتج اقتراح يراجعه الموظف قبل الحفظ
  function readBulletin(text) {
    const t = String(text || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[٬,](?=\d{3})/g, '').replace(/٫/g, '.').replace(/\s+/g, ' '), out = {};
    for (const m of MATS.items) { const re = new RegExp(m.find, 'g'); let k; while ((k = re.exec(t))) { const rest = t.slice(k.index + k[0].length, k.index + k[0].length + 170), a = rest.match(/(\d+(?:\.\d+)?)\s*(?:(ألف\S*)\s*(?:و\s*(\d+(?:\.\d+)?))?\s*)?جنيه/); if (!a) continue; const other = MATS.items.some(x => x.id !== m.id && new RegExp(x.find).test(rest.slice(0, a.index))); if (other) continue; out[m.id] = +a[1] * (a[2] ? 1000 : 1) + (+a[3] || 0); break; } }
    return out;
  }
  function addMaterials(x) {
    x = x || {}; const month = String(x.month || ''), src = String(x.source || '').trim().slice(0, 200), url = String(x.url || '').trim().slice(0, 600), by = String(x.by || '').trim().slice(0, 200), p = {}, errors = []; let n = 0;
    if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) errors.push('اختر شهر النشرة.'); else if (month > ymOf(today())) errors.push('شهر النشرة في المستقبل.');
    if (src.length < 3) errors.push('اكتب المصدر.'); if (url && !/^https?:\/\/[^\s"'<>]+$/i.test(url)) errors.push('الرابط يجب أن يبدأ بـ https:// أو http://.'); if (by.length < 3) errors.push('اكتب اسمك.');
    MATS.items.forEach(m => { const v = x.prices && x.prices[m.id]; if (v === '' || v == null) return; if (!(+v > 0)) errors.push('سعر ' + m.ar + ' غير صحيح.'); else { p[m.id] = +v; n++; } }); if (!n) errors.push('اكتب سعر مادة واحدة على الأقل.');
    const last = matMonths().find(m => m.month !== month), far = last ? MATS.items.filter(m => p[m.id] && last.p[m.id] && (p[m.id] > last.p[m.id] * 2 || p[m.id] < last.p[m.id] / 2)).map(m => m.ar) : [];
    if (errors.length) return { ok: false, errors }; if (far.length && !x.confirm) return { ok: false, confirm: true, errors: ['السعر بعيد عن آخر نشرة: ' + far.join('، ') + '. راجع الرقم والوحدة.'] };
    state.materials = state.materials.filter(m => m.month !== month).concat({ month, p, src, url, by }); log('إضافة نشرة مواد بناء', ymAr(month) + '، عدد المواد: ' + n, by); return { ok: true, n };
  }
  // تكلفة البناء الجديدة = الحالية + مجموع (الكمية × فرق سعر المادة). لا يُقترح شيء بلا كميات من مقايسة، ولا لو التكلفة أحدث من النشرة
  function buildProposal(i) {
    const r = REFS['build:' + i], L = matMonths(), qs = MATS.items.filter(m => refHas('qty:' + m.id)); if (!r || r.status === 'missing') return { ok: false, why: 'لا توجد تكلفة حالية لهذا المستوى.' };
    const to = L[0], from = L.find(m => m.month <= ymOf(r.date)); if (!from || to.month <= ymOf(r.date)) return { ok: false, why: 'التكلفة الحالية (' + ymAr(ymOf(r.date)) + ') أحدث من آخر نشرة (' + ymAr(to.month) + ').', cur: r.value };
    if (!qs.length) return { ok: false, needQty: true, why: 'الكميات في متر البناء ناقصة.', cur: r.value };
    const parts = qs.filter(m => from.p[m.id] && to.p[m.id]).map(m => ({ ar: m.ar, qty: REFS['qty:' + m.id].value, a: from.p[m.id], b: to.p[m.id], diff: REFS['qty:' + m.id].value * (to.p[m.id] - from.p[m.id]) })), diff = parts.reduce((s, x) => s + x.diff, 0);
    return { ok: parts.length > 0, key: r.key, cur: r.value, neu: Math.round(r.value + diff), from: from.month, to: to.month, parts, why: parts.length ? '' : 'لا توجد مادة لها سعر في الشهرين.' };
  }
  const sendProposal = (i, by) => { const p = buildProposal(i); if (!p.ok) return { ok: false, errors: [p.why] }; const d = p.to + '-28'; return setRef(p.key, { value: p.neu, source: 'تعديل بفرق أسعار المواد: ' + MATS.src + '، ' + ymAr(p.to), date: d > today() ? today() : d, enteredBy: by, confirm: true }); };
  /* ما يحتاج تحديثًا كل شهر، وآخر تاريخ له. مضى أكثر من شهر = حان التحديث */
  const updates = () => { const newest = g => Object.values(REFS).filter(r => r.group === g && r.status !== 'missing').reduce((a, r) => r.date > a ? r.date : a, ''), mm = matMonths()[0], rows = [['ads', RL.stats.dateMax], ['rate', REFS.rate.date], ['land', newest('land')], ['build', newest('build')], ['materials', mm.published || mm.month + '-28'], ['rents', state.contracts.reduce((a, r) => r.date > a ? r.date : a, RENTS.sources.reduce((a, x) => x.date > a ? x.date : a, ''))]]; return rows.map(([id, date]) => ({ id, date, days: Math.max(0, Math.round((Date.parse(today()) - Date.parse(date)) / 864e5)) })).map(x => Object.assign(x, { due: x.days > 31 })); };

  /* ==================== الطبقة الفعلية: إعلانات بيع سكنية حقيقية ==================== */
  const RL = (function () {
    const C = {}; DATA.cols.forEach((c, i) => C[c] = i);
    const T = TYPES.residential;
    const cities = CITY_RAW.map(a => ({ id: a[0], key: a[1], ar: a[2], gov: a[3], lat: a[4], lng: a[5], dLat: a[6], dLng: a[7], aliases: a[8], real: true, zones: [], n: 0 }));
    const byKey = {}; cities.forEach(c => { byKey[c.key] = c; D[c.id] = c; });

    // خارج حدود مدينته: إما داخل مدينة أخرى في محافظة مختلفة، أو أبعد من 50 كم. القرب من الحدود لا يكفي للاستبعاد
    const offKm = (c, lat, lng) => Math.hypot(Math.max(0, Math.abs(lat - c.lat) - c.dLat) * 111.2, Math.max(0, Math.abs(lng - c.lng) - c.dLng) * 111.2 * Math.cos(lat * Math.PI / 180));
    const misplaced = (city, lat, lng) => { const km = offKm(city, lat, lng); return km > 0 && (km > 50 || cities.some(c => c.gov !== city.gov && offKm(c, lat, lng) === 0)); };

    /* --- التنقية: كل استبعاد له سبب معدود --- */
    const st = { raw: DATA.rows.length, project: 0, nonRes: 0, incomplete: 0, wrongCity: 0, outlier: 0, dup: 0, instNoTerms: 0, extreme: 0, installments: 0, cash: 0, cityFixed: 0 };
    const seen = new Set(); let rows = [];   // إعلانات الكاش، ومعها إعلانات التقسيط بعد تحويلها إلى سعرها الكاش اليوم
    for (const a of DATA.rows) {
      const t = DATA.types[a[C.type]], price = a[C.price], area = a[C.area];
      if (t === 'Compound Project' || t === 'Building' || t === '') { st.project++; continue; }      // سعر مشروع كامل لا وحدة
      if (!(t in SUBMAP)) { st.nonRes++; continue; }                                                // تجاري/طبي/فندقي: أقل من أن يُبنى عليه نموذج
      if (!price || !area) { st.incomplete++; continue; }
      const d0 = DATA.districts[a[C.district]], district = DNORM[d0] || d0, c0 = DATA.cities[a[C.city]], cFix = CITY_FIX[c0 + '|' + district];
      const city = byKey[cFix || c0], sub = SUBMAP[t], lat = a[C.lat], lng = a[C.lng];
      if (lat != null && misplaced(city, lat, lng)) { st.wrongCity++; continue; }                   // موقعه على الخريطة في محافظة غير المكتوبة
      const list = price / area;
      if (area < 20 || area > 3000 || list < 8000 || list > 400000) { st.outlier++; continue; }
      const key = [city.id, sub, Math.round(area), Math.round(price)].join('|'); if (seen.has(key)) { st.dup++; continue; } seen.add(key);
      const yrs = a[C.years], byInst = a[C.installment] || (yrs || 0) >= 2;
      if (byInst && (!yrs || a[C.downPct] == null)) { st.instNoTerms++; continue; }                 // بلا مدة أو بلا مقدم معلن: لا يمكن تحويله دون افتراض
      const pay = byInst ? { down: clamp(a[C.downPct] / 100, 0, .95), years: yrs } : null, compound = DATA.compounds[a[C.compound]]; if (cFix) st.cityFixed++;
      rows.push({ id: '', ref: String(a[C.id]), type: 'residential', kind: 'sale', real: true, portal: DATA.portals[a[C.portal]], districtId: city.id, pocketId: null, district, compound, units: area, f: { usage: sub, bed: t === 'Studio' ? 0 : a[C.bed], bath: a[C.bath], finish: a[C.finish] - 1, completion: a[C.completion], comp: (compound || /Compound/.test(district)) ? 1 : 0 }, ask: price, pay, ppu: cashEq(price, pay, rateNow()) / area, date: DATA.dates[a[C.scraped]], lat: a[C.lat], lng: a[C.lng] });
    }
    /* --- السعر الشاذ عن مدينته: أبعد من 3 أضعاف المدى الربيعي، على لوغاريتم سعر المتر كاش.
       القاعدة من معيار IAAO لدراسات النسب (2013)، الملحق B: الحد 3.0 × IQR للقيم الشاذة جدًا، مع جواز التحويل اللوغاريتمي --- */
    {
      const by = {}; for (const r of rows) (by[r.districtId] = by[r.districtId] || []).push(Math.log(r.ppu));
      const lim = {}; for (const id in by) if (by[id].length >= 8) { const a = quantile(by[id], .25), b = quantile(by[id], .75); lim[id] = [a - 3 * (b - a), b + 3 * (b - a)]; }
      rows = rows.filter(r => { const L = lim[r.districtId], x = Math.log(r.ppu); if (!L || (x >= L[0] && x <= L[1])) return true; st.extreme++; return false; });
      rows.forEach((r, i) => { r.id = 'L' + (i + 1); if (r.pay) st.installments++; else st.cash++; });
    }
    /* --- اسم المجمّع في المصدر قد يكون خطأ: المجمّع مكان واحد، فما يبعد عن وسط إعلاناته أكثر من 5 كم لا يُنسب إليه --- */
    {
      const g = {}; for (const r of rows) if (r.compound && r.lat != null) (g[r.districtId + '|' + r.compound] = g[r.districtId + '|' + r.compound] || []).push(r);
      for (const k in g) { const a = g[k], la = median(a.map(r => r.lat)), lo = median(a.map(r => r.lng)), far = a.filter(r => Math.hypot((r.lat - la) * 111.2, (r.lng - lo) * 96) > 5); (far.length * 2 >= a.length ? a : far).forEach(r => { r.compound = ''; }); }
    }
    /* --- المناطق الفرعية: مجمّع سكني له 5 إعلانات فأكثر، أو حي محدد له 6 فأكثر --- */
    const cc = {}, dc = {};
    for (const r of rows) { if (r.compound) cc[r.compound] = (cc[r.compound] || 0) + 1; if (!GENERIC.test(r.district)) dc[r.district] = (dc[r.district] || 0) + 1; }
    const zByName = {}, zones = [];
    for (const r of rows) {
      const nm = (r.compound && cc[r.compound] >= 5) ? r.compound : (!GENERIC.test(r.district) && dc[r.district] >= 6) ? r.district : null;
      if (!nm) continue;
      let z = zByName[nm]; if (!z) { z = zByName[nm] = { name: nm, ar: ZONE_AR[nm] || nm, compound: !!cc[nm], n: 0, byCity: {} }; zones.push(z); }
      z.n++; z.byCity[r.districtId] = (z.byCity[r.districtId] || 0) + 1; r._z = z;
    }
    zones.sort((a, b) => a.name < b.name ? -1 : 1).forEach((z, i) => { z.id = 'z' + (i + 1); P[z.id] = z; z.districtId = Object.keys(z.byCity).sort((a, b) => z.byCity[b] - z.byCity[a])[0]; });
    for (const r of rows) { if (r._z) { r.pocketId = r._z.id; delete r._z; } D[r.districtId].n++; }
    // المجمّع الواقع داخل حي له اسم (مثل Encore في الجونة) يُعرض على الخريطة ضمن هذا الحي، لا كحي منفصل
    const homeOf = {}; for (const z of zones) if (z.compound) { const ds = rows.filter(r => r.pocketId === z.id).map(r => r.district), top = ds.filter(x => x === ds[0]).length === ds.length && !GENERIC.test(ds[0]) && zByName[ds[0]]; if (top && top !== z) { homeOf[z.id] = top.id; } }
    for (const c of cities) c.zones = zones.filter(z => (z.byCity[c.id] || 0) >= 3).sort((a, b) => b.byCity[c.id] - a.byCity[c.id]);
    const R3 = rng(20261214); rows.forEach(r => { r.test = !r.pay && R3() < .2; });   // الدقة تُقاس على الكاش وحده، لأن سعره معلن بلا تحويل
    st.clean = rows.length; st.test = rows.filter(r => r.test).length; st.train = st.clean - st.test;
    st.byPortal = {}; st.dateMin = '9'; st.dateMax = '';
    for (const r of rows) { const p = st.byPortal[r.portal] = st.byPortal[r.portal] || { count: 0, latest: '' }; p.count++; if (r.date > p.latest) p.latest = r.date; if (r.date < st.dateMin) st.dateMin = r.date; if (r.date > st.dateMax) st.dateMax = r.date; }
    st.cities = cities.filter(c => c.n >= 8).length; st.zones = zones.length;

    /* --- النموذج: انحدار لوغاريتمي على سعر المتر كاش + أثر المدينة + أثر المنطقة الفرعية (منكمش) --- */
    const K = 14;
    const GROUPS = [['المساحة', [0]], ['غرف النوم والحمّامات', [1, 2]], ['نوع الوحدة', [3, 4, 5, 6]], ['مستوى التشطيب', [7, 8, 9, 10]], ['حالة التسليم', [11, 12]], ['داخل مجمّع سكني (كمبوند)', [13]]];
    const impBed = r => r.f.bed == null ? clamp(Math.round(r.units / 55), 1, 6) : r.f.bed;
    const impBath = r => r.f.bath == null ? clamp(Math.round(r.units / 75), 1, 5) : r.f.bath;
    const fx = r => { const f = r.f; return [Math.log(r.units / 150), clamp(impBed(r), 1, 7) - 3, clamp(impBath(r), 1, 6) - 2, +(f.usage === 1), +(f.usage === 2), +(f.usage === 3), +(f.usage === 4), +(f.finish === 0), +(f.finish === 1), +(f.finish === 2), +(f.finish === 3), +(f.completion === 1), +(f.completion === 2), f.comp ? 1 : 0]; };
    function fit(tr) {
      const nC = cities.length, nZ = zones.length, Pn = 1 + K + nC + nZ, ci = {}, zi = {}; cities.forEach((c, i) => ci[c.id] = i); zones.forEach((z, i) => zi[z.id] = i);
      const A = Array.from({ length: Pn }, () => new Array(Pn).fill(0)), b = new Array(Pn).fill(0);
      for (const r of tr) {
        const f = fx(r), nz = [[0, 1]]; for (let k = 0; k < K; k++) if (f[k]) nz.push([1 + k, f[k]]);
        nz.push([1 + K + ci[r.districtId], 1]); if (r.pocketId) nz.push([1 + K + nC + zi[r.pocketId], 1]);
        const y = Math.log(r.ppu);
        for (const [a, va] of nz) { b[a] += va * y; for (const [c, vc] of nz) A[a][c] += va * vc; }
      }
      for (let j = 1; j <= K + nC; j++) A[j][j] += .05;
      for (let j = 0; j < nZ; j++) A[1 + K + nC + j][1 + K + nC + j] += 1;
      const beta = solve(A, b), m = { rows: tr, b0: beta[0], bf: beta.slice(1, 1 + K), cfe: {}, zfe: {}, cn: {}, xbar: {}, zbar: {} };
      cities.forEach((c, i) => { m.cfe[c.id] = beta[1 + K + i]; m.cn[c.id] = 0; }); zones.forEach((z, i) => { m.zfe[z.id] = beta[1 + K + nC + i]; });
      m.lin = r => dot(m.bf, fx(r)); m.loc = r => m.cfe[r.districtId] + (r.pocketId ? m.zfe[r.pocketId] : 0);
      const xs = {}, zs = {}; let cs = 0;
      for (const r of tr) { const c = r.districtId, f = fx(r), xb = xs[c] = xs[c] || new Array(K).fill(0); m.cn[c]++; for (let k = 0; k < K; k++) xb[k] += f[k]; zs[c] = (zs[c] || 0) + (r.pocketId ? m.zfe[r.pocketId] : 0); cs += m.cfe[c]; }
      for (const c in xs) { m.xbar[c] = xs[c].map(v => v / m.cn[c]); m.zbar[c] = zs[c] / m.cn[c]; }
      m.cfeMean = cs / tr.length;
      return m;
    }
    /* --- العقارات المشابهة بثلاث درجات توسيع، ثم تسوية الفروق بمعاملات النموذج --- */
    function core(m, s, exclude) {
      const pool0 = exclude ? m.rows.filter(r => r.id !== exclude) : m.rows, u = s.f.usage, inCity = pool0.filter(r => r.districtId === s.districtId);
      if (inCity.length < 8) return { ok: false, nCity: inCity.length };
      const t1 = s.pocketId ? pool0.filter(r => r.pocketId === s.pocketId && r.f.usage === u) : [], t2 = inCity.filter(r => r.f.usage === u);
      let tier, pool;
      if (t1.length >= 5) { tier = 1; pool = t2.length >= 8 ? t2.concat(t1.filter(r => r.districtId !== s.districtId)) : t1; }
      else if (t2.length >= 8) { tier = 2; pool = t2; }
      else { tier = 3; const cf = m.cfe[s.districtId]; pool = inCity.concat(pool0.filter(r => r.districtId !== s.districtId && r.f.usage === u && Math.abs(m.cfe[r.districtId] - cf) <= .15)); }
      const lin = m.lin(s), loc = m.loc(s), sb = impBed(s), a = s.f;
      const comps = pool.map(r => {
        const b = r.f;
        const pen = .9 * Math.abs(Math.log(r.units / s.units)) + .12 * Math.abs(impBed(r) - sb) + (b.usage !== u ? .5 : 0) + (a.finish >= 0 && b.finish >= 0 ? .12 * Math.abs(a.finish - b.finish) : .08)
          + (a.completion && b.completion && a.completion !== b.completion ? .2 : 0) + (s.pocketId && r.pocketId === s.pocketId ? 0 : r.districtId === s.districtId ? .45 : 1.2) + ((b.comp ? 1 : 0) !== (a.comp ? 1 : 0) ? .2 : 0);
        return { r, sim: 100 * Math.exp(-pen) };
      }).sort((x, y) => y.sim - x.sim).slice(0, 8);
      for (const c of comps) c.adjLog = Math.log(c.r.ppu) + (lin - m.lin(c.r)) + (loc - m.loc(c.r));
      // القيمة = متوسط رقمين ظاهرين للمقيّم: توقّع النموذج (hed)، ووسيط الأسعار المعدّلة في خطوة المقارنة (comp). المقارنة بين الطرق في tools/method-test.js
      const adj = comps.map(c => c.adjLog), med = median(adj), hed = Math.exp(m.b0 + lin + loc), comp = median(adj.map(Math.exp));
      return { ok: true, m, tier, comps, hed, comp, ppu: (hed + comp) / 2, sigmaC: Math.max(1.4826 * median(adj.map(v => Math.abs(v - med))), .03), lin, loc, nCity: inCity.length, nT1: t1.length, nT2: t2.length };
    }
    // نصف عرض نطاق الـ80% لكل درجة توسيع، من أخطاء تقدير سجلات لم يرها النموذج (تحقق متقاطع بخمس طيّات)
    function cvQ(tr) {
      const R4 = rng(11), fold = tr.map(() => Math.floor(R4() * 5)), by = { 1: [], 2: [], 3: [] }, all = [];
      for (let k = 0; k < 5; k++) { const m = fit(tr.filter((r, i) => fold[i] !== k)); tr.forEach((r, i) => { if (fold[i] !== k) return; const v = core(m, r); if (!v.ok || r.pay) return; const e = Math.abs(Math.log(v.ppu / r.ppu)); by[v.tier].push(e); all.push(e); }); }
      const qa = quantile(all, .8), q = {}; for (const t of [1, 2, 3]) q[t] = by[t].length >= 30 ? quantile(by[t], .8) : qa;
      q[2] = Math.max(q[2], q[1]); q[3] = Math.max(q[3], q[2]);
      return q;
    }
    let model = fit(rows); model.q80 = cvQ(rows);
    function setRate() { for (const r of rows) if (r.pay) r.ppu = cashEq(r.ask, r.pay, rateNow()) / r.units; model = fit(rows); model.q80 = cvQ(rows); pmc = evc = evM = null; }
    const inputOf = r => ({ type: 'residential', districtId: r.districtId, pocketId: r.pocketId, units: r.units, f: r.f, _exclude: r.id });
    const cityStat = (m, id, cls) => { const rs = ofCls(m.rows, cls).filter(r => r.districtId === id); return { n: rs.length, cash: rs.filter(r => !r.pay).length, inst: rs.filter(r => r.pay).length, med: median(rs.map(r => r.ppu)) }; };
    const TIER_AR = { 1: 'المنطقة الفرعية نفسها', 2: 'المدينة نفسها', 3: 'المدينة مع مدن متقاربة سعريًا' };

    function valuate(input, o) {
      o = o || {}; input = input || {}; const errors = [], fi = input.f || {}, num = (v, def) => (v === '' || v == null || isNaN(+v)) ? def : +v;
      const city = D[input.districtId]; if (!city || !city.real) return { ok: false, code: 'invalid', errors: ['المدينة غير معروفة للنوع السكني. اختر مدينة من القائمة (راجع GET /api/v1/meta).'] };
      const units = num(input.units, NaN); if (!(units >= 20 && units <= 3000)) errors.push('المساحة يجب أن تكون بين 20 و3,000 م².');
      const bed = num(fi.bed, null), bath = num(fi.bath, null);
      if (bed != null && !(bed >= 0 && bed <= 12)) errors.push('عدد غرف النوم يجب أن يكون بين 0 و12.');
      if (bath != null && !(bath >= 0 && bath <= 12)) errors.push('عدد الحمّامات يجب أن يكون بين 0 و12.');
      if (errors.length) return { ok: false, code: 'invalid', errors };
      const f = { usage: clamp(Math.round(num(fi.usage, 0)), 0, 4), bed: bed == null ? null : Math.round(bed), bath: bath == null ? null : Math.round(bath), finish: clamp(Math.round(num(fi.finish, -1)), -1, 3), completion: clamp(Math.round(num(fi.completion, 0)), 0, 2), comp: fi.comp ? 1 : 0 };
      const z = input.pocketId && P[input.pocketId] && P[input.pocketId].byCity && P[input.pocketId].byCity[city.id] ? P[input.pocketId] : null;
      const s = { type: 'residential', districtId: city.id, pocketId: z ? z.id : null, street: String(input.street || '').slice(0, 120), units, f };
      // «باقي المناطق» أماكن متباعدة السعر: بلا حي محدد لا يوجد رقم له معنى
      const extra = typeof input.pocketId === 'string' && input.pocketId.startsWith('p:') ? input.pocketId.slice(2) : '';
      if (extra) return {
        ok: false, code: 'insufficient', type: 'residential', typeAr: T.ar, district: `${city.ar}، ${extra}`, units, check: checkPoint(city.id, extra, clsOfUnit(f), { placeOnly: true }),
        reasons: [`لا توجد عندنا إعلانات كافية في ${extra}، وأسعار الأحياء القريبة مختلفة عنها.`],
        suggestions: ['أضف إعلانات أو صفقات لهذا الحي، ثم أعد الحساب.', 'أحِل العقار إلى اللجنة لتقدير يدوي بمعاينة ميدانية.']
      };
      if (city.id === 'rcr' && !z && !o.anyPlace) return {
        ok: false, code: 'insufficient', type: 'residential', typeAr: T.ar, district: city.ar,
        reasons: ['الحي غير محدد، وأسعار أحياء القاهرة متباعدة جدًا. رقم واحد لها كلها يكون مضللًا.', `إعلاناتنا هنا تغطي: ${city.zones.map(x => x.ar).join('، ')}.`],
        suggestions: ['اختر الحي من القائمة في الخطوة الأولى.', 'لو الحي غير موجود، راجع سعره في جدول «السعر حسب المكان ونوع الوحدة» في خريطة الأسعار، وأحِل العقار للمعاينة.']
      };
      const m = o.model || model, c = core(m, s, input._exclude);
      if (!c.ok) return {
        ok: false, code: 'insufficient', type: 'residential', typeAr: T.ar, district: city.ar,
        reasons: [`عدد الإعلانات السكنية الفعلية المتاحة في ${city.ar}: ${c.nCity}، والحد الأدنى لإصدار تقدير هو 8.`, 'لا تُستخدم بيانات مدن أخرى بديلًا كاملًا عن بيانات المدينة نفسها، حتى لا يصدر رقم بلا سند محلي.'],
        suggestions: ['إضافة مصدر بيانات مرخّص يغطي هذه المدينة.', 'إحالة الحالة إلى لجنة التقييم لتقدير يدوي بمعاينة ميدانية.']
      };
      const methods = [
        { key: 'hedonic', ar: MODEL_AR, ppu: c.hed, weight: .5, note: `تعلّم من ${m.rows.length.toLocaleString('en-US')} إعلان`, trained: m.rows.length },
        { key: 'comps', ar: 'وسيط العقارات المشابهة', ppu: c.comp, weight: .5, note: `${c.comps.length} إعلانات فعلية بعد تعديل الفروق` }
      ];
      methods.forEach(x => { x.value = x.ppu * units; });
      const ck = o.noCheck ? null : checkPoint(city.id, z && z.ar, clsOfUnit(f), { own: !!(z && z.compound), skip: o.skipSrc });
      const ppu = c.ppu, disagree = Math.abs(Math.log(c.hed / c.comp)) / 2, half = Math.max(m.q80[c.tier], disagree);
      // رقمنا أكثر من مرة ونصف أعلى حد معتاد منشور، والعقار خارج كمبوند: إعلاناتنا هنا من سوق آخر (أبراج جديدة)، فلا نُصدر رقمًا
      if (ck && !f.comp && ppu > ck.top * CHECK_FAR) { const zr = m.rows.filter(r => z && r.pocketId === z.id && clsOfUnit(r.f) === clsOfUnit(f)), inst = zr.filter(r => r.pay).length; return {
        ok: false, code: 'insufficient', type: 'residential', typeAr: T.ar, district: z ? `${city.ar}، ${z.ar}` : city.ar, units, check: ck,
        reasons: [`إعلاناتنا في ${z ? z.ar : city.ar} لا تمثل عقارك${inst * 2 >= zr.length && zr.length ? `: ${inst} من ${zr.length} في أبراج جديدة بالتقسيط` : ''}. سعر المتر منها ${Math.round(ppu / 100) * 100 >= 1000 ? (Math.round(ppu / 100) * 100).toLocaleString('en-US') : ppu} جنيه، وأعلى سعر معتاد منشور للمكان ${ck.top.toLocaleString('en-US')}.`],
        suggestions: ['لو العقار داخل كمبوند أو برج جديد، حدّد ذلك في «مواصفات إضافية» ثم أعد الحساب.', 'غير ذلك، أحِل العقار إلى اللجنة لتقدير يدوي بمعاينة ميدانية.']
      }; }
      const market = { disc: T.disc, value: ppu * units, low: ppu * units * Math.exp(-half), high: ppu * units * Math.exp(half), ppu, spread: half / 1.28, methods };
      const rc = rentFrom(city.id, s.pocketId, f), rent = rc ? { ok: true, contracts: rc.n, n: rc.n, monthly: rc.med * units, annual: rc.med * units * 12, low: rc.p25 * units * 12, high: rc.p75 * units * 12, ppuMonthly: rc.med, sources: [], method: `وسيط إيجار المتر في ${rc.n} عقد إيجار مسجّل لنفس النوع في ${rc.place}: ${Math.round(rc.med).toLocaleString('en-US')} جنيه × ${units.toLocaleString('en-US')} م².` } : rentPublished(city.id, s.pocketId, f, units, input.rent);

      // الموثوقية: تبدأ من 80 لأن المصدر أسعار عرض لا صفقات منفذة
      let score = 80; const reasons = [{ ok: false, text: 'المصدر أسعار عرض معلنة لا صفقات منفذة، والسعر النهائي قد ينزل بالتفاوض.' }];
      if (c.tier === 1) reasons.push({ ok: true, text: `${c.nT1} إعلانًا من النوع نفسه داخل ${P[s.pocketId].ar}.` });
      else if (c.tier === 2) { score -= 10; reasons.push({ ok: false, text: s.pocketId ? `إعلانات النوع نفسه داخل ${P[s.pocketId].ar} قليلة (${c.nT1})، فاعتُمد على ${c.nT2} إعلانًا في ${city.ar}.` : `لم تُحدَّد منطقة فرعية، فاعتُمد على ${c.nT2} إعلانًا من النوع نفسه في ${city.ar} كلها.` }); }
      else { score -= 24; reasons.push({ ok: false, text: `إعلانات النوع نفسه في ${city.ar} قليلة (${c.nT2})، فوُسِّع البحث إلى أنواع أخرى في المدينة وإلى مدن متقاربة سعريًا.` }); }
      const hw = Math.round((Math.exp(half) - 1) * 100);
      if (half <= .3) reasons.push({ ok: true, text: `نطاق التقدير ضيق نسبيًا (حتى +${hw}%).` }); else if (half <= .45) { score -= 8; reasons.push({ ok: false, text: `نطاق التقدير متوسط الاتساع (حتى +${hw}%).` }); } else { score -= 16; reasons.push({ ok: false, text: `نطاق التقدير واسع (حتى +${hw}%) لتباين أسعار العرض في هذه الشريحة.` }); }
      if (f.finish < 0) { score -= 3; reasons.push({ ok: false, text: 'مستوى التشطيب غير محدد.' }); }
      const us = m.rows.filter(r => r.districtId === city.id).map(r => r.units); if (units < quantile(us, .03) || units > quantile(us, .97)) { score -= 10; reasons.push({ ok: false, text: 'مساحة العقار خارج النطاق المعتاد لإعلانات المدينة.' }); }
      if (disagree > .1) { score -= 8; reasons.push({ ok: false, text: `توقّع النموذج بعيد عن العقارات المشابهة (${Math.round((Math.exp(disagree * 2) - 1) * 100)}% بينهما).` }); } else reasons.push({ ok: true, text: `الفرق بين توقّع النموذج والعقارات المشابهة ${Math.round((Math.exp(disagree * 2) - 1) * 100)}%، وحد التنبيه 22%.` });
      const avgSim = c.comps.reduce((x, y) => x + y.sim, 0) / c.comps.length; if (avgSim < 35) { score -= 8; reasons.push({ ok: false, text: 'درجة تشابه العقارات المشابهة مع العقار منخفضة.' }); }
      // مقارنة بسعر منشور لنفس المكان والنوع: لا تغيّر القيمة، لكن البعد عنه يخفض الموثوقية
      if (ck) {
        ck.state = ppu > ck.hi ? 'above' : ppu < ck.lo ? 'below' : 'inside'; ck.far = ppu > ck.top * CHECK_FAR || ppu < ck.bottom / CHECK_FAR;
        const where = `${UNIT_CLS[ck.cls][0]} ${ck.place || city.ar} في ${ck.src}`;
        if (ck.state === 'inside') reasons.push({ ok: true, text: `سعر المتر داخل المعتاد لـ${where}.` });
        else { score -= ck.far ? 40 : 12; reasons.unshift({ ok: false, text: `سعر المتر ${ck.state === 'above' ? 'أعلى من' : 'أقل من'} المعتاد لـ${where}${ck.far ? ' بفرق كبير' : ''}.` }); }
      }
      score = clamp(Math.round(score), 5, 95); const letter = letterOf(score);

      const xs = fx(s), xbar = m.xbar[city.id], factors = [];
      // اسم العامل يذكر قيمة العقار نفسه، حتى لا يُقرأ «كمبوند −24%» على أنه داخل كمبوند
      const own = [`المساحة: ${units.toLocaleString('en-US')} م²`, f.bed == null && f.bath == null ? 'الغرف والحمّامات: غير محددة' : `الغرف: ${f.bed == null ? '؟' : f.bed} · الحمّامات: ${f.bath == null ? '؟' : f.bath}`, `نوع الوحدة: ${USAGE.residential[f.usage]}`, f.finish < 0 ? 'التشطيب: غير محدد' : FINISH[f.finish], f.completion ? COMPLETION[f.completion] : 'حالة التسليم: غير محددة', f.comp ? 'داخل كمبوند' : 'خارج كمبوند'];
      GROUPS.forEach(([, idx], gi) => { let v = 0; for (const k of idx) v += m.bf[k] * (xs[k] - xbar[k]); factors.push({ label: own[gi], pct: Math.exp(v) - 1 }); });
      factors.push({ label: z ? `${z.ar} مقارنةً بمتوسط ${city.ar}` : `خارج المناطق الفرعية المعرّفة في ${city.ar}`, pct: Math.exp((z ? m.zfe[z.id] : 0) - m.zbar[city.id]) - 1 });
      factors.push({ label: `${city.ar} مقارنةً بمتوسط العينة`, pct: Math.exp(m.cfe[city.id] - m.cfeMean) - 1 });
      factors.sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct));
      const srcAgg = {}; for (const k of c.comps) { const a = srcAgg[k.r.portal] = srcAgg[k.r.portal] || { name: k.r.portal, count: 0, latest: '' }; a.count++; if (k.r.date > a.latest) a.latest = k.r.date; }
      const cs = cityStat(m, city.id);
      return {
        ok: true, asOf: st.dateMax, type: 'residential', typeAr: T.ar, unit: T.unit, units, evidence: 'real',
        district: { id: city.id, ar: city.ar, gov: city.gov }, sector: z ? z.ar : null, street: s.street,
        summary: `${describe(s)} — ${units.toLocaleString('en-US')} ${T.unit} — ${city.ar}`, subject: s, widened: c.tier === 3, tier: c.tier, tierAr: TIER_AR[c.tier],
        market, rent, check: ck, confidence: { score, letter, grade: GRADE[letter][0], gradeAr: GRADE[letter][1], reasons }, fieldVisit: letter === 'D',
        factors: factors.filter(x => Math.abs(x.pct) >= .005).slice(0, 7),
        comparables: c.comps.map(k => { const r = k.r; return { id: r.id, ref: r.ref, source: r.portal, district: D[r.districtId].ar, sector: r.pocketId ? P[r.pocketId].ar : (r.compound || ZONE_AR[r.district] || r.district || '—'), units: r.units, desc: describe(r), date: r.date, km: null, ask: r.ask, pay: r.pay, cash: Math.round(r.ppu * r.units), ppu: Math.round(r.ppu), adjPpu: Math.round(Math.exp(k.adjLog)), sim: Math.round(k.sim) }; }),
        rentComparables: [], cashRate: { value: REFS.rate.value, name: REFS.rate.source, url: REFS.rate.url, date: REFS.rate.date, status: REFS.rate.status }, sources: Object.values(srcAgg).sort((x, y) => y.count - x.count), dataset: DATA.meta,
        anchors: { ours: [{ label: `وسيط سعر المتر كاش في بياناتنا — ${city.ar} (${cs.n} إعلانًا)`, value: Math.round(cs.med) }], items: DATA.anchors.filter(a => a.seg === 'residential' && (!a.city || a.city === city.key)) },
        assumptions: [{ label: 'القيمة السوقية', value: 'متوسط رقمين بوزن متساوٍ: توقّع النموذج ووسيط العقارات المشابهة' }, { label: 'إعلانات التقسيط', value: `تُحوَّل إلى كاش بمعدل ${+(rateNow() * 100).toFixed(2)}% سنويًا، بافتراض أقساط متساوية كل 3 أشهر` }, { label: 'خصم التفاوض', value: 'غير مطبَّق: لا مصدر موثّق لنسبته' }, { label: 'القيمة الإيجارية', value: 'من إيجارات فعلية معروضة أو عقود مسجّلة، لا كنسبة ثابتة من سعر البيع' }, { label: 'نطاق الـ80%', value: 'من أخطاء التحقق المتقاطع لدرجة التوسيع المستخدمة' }]
      };
    }

    /* --- الخريطة السعرية --- */
    let pmc = null;
    const ofCls = (rs, cls) => UNIT_CLS[cls] ? rs.filter(r => clsOfUnit(r.f) === cls) : rs;
    function saleMap(cls) {
      pmc = pmc || {}; if (!UNIT_CLS[cls]) cls = ''; if (pmc[cls]) return pmc[cls];
      const breaks = cls ? saleMap('').breaks : null;   // الألوان نفسها في كل الفئات حتى تصح المقارنة
      return (pmc[cls] = buildMap({ type: 'residential', kind: 'sale', real: true, cls, unit: T.unit, breaks, placeName: id => P[id].ar }, ofCls(rows, cls), id => D[id], (pid, rs, d) => { const pts = rs.filter(r => r.lat != null && Math.abs(r.lat - d.lat) <= d.dLat && Math.abs(r.lng - d.lng) <= d.dLng); return pts.length ? [median(pts.map(r => r.lat)), median(pts.map(r => r.lng))] : null; }, homeOf));
    }
    function priceMap(kind, cls) {
      if (kind !== 'rent') return saleMap(cls);
      return buildMap({ type: 'residential', kind, real: true, unit: T.unit }, [], null, null);   // لا خريطة إيجار للسكني: الإيجارات المنشورة قليلة، فتُعرض قائمة لا ألوانًا
    }

    /* --- قياس الدقة: 20% من الإعلانات معزولة تمامًا عن التدريب وعن العقارات المشابهة --- */
    let evc = null, evM = null;
    // عينة من الإعلانات المعزولة عن التدريب، تُقيَّم بالنموذج الذي لم يرها
    function holdoutSample(k) { evaluate(); const te = rows.filter(r => r.test), step = Math.max(1, Math.floor(te.length / k)), out = []; for (let i = 0; i < te.length && out.length < k; i += step) { const r = te[i]; out.push({ input: { type: 'residential', districtId: r.districtId, pocketId: r.pocketId, units: r.units, f: r.f }, value: r.ask, basis: 'ask', source: r.portal + ' #' + r.ref, model: evM }); } return out; }
    function evaluate() {
      if (evc) return evc;
      const tr = rows.filter(r => !r.test), te = rows.filter(r => r.test), m = fit(tr); m.q80 = cvQ(tr);
      evM = m; const e = [], byC = {}, byT = { 1: [], 2: [], 3: [] }; let cover = 0, refused = 0;
      for (const r of te) {
        const c = core(m, r); if (!c.ok) { refused++; continue; }
        const le = Math.abs(Math.log(c.ppu / r.ppu)), ae = Math.abs(c.ppu / r.ppu - 1); e.push(ae); byT[c.tier].push(ae); (byC[r.districtId] = byC[r.districtId] || []).push(ae);
        if (le <= Math.max(m.q80[c.tier], Math.abs(Math.log(c.hed / c.comp)) / 2)) cover++;
      }
      const sm = a => ({ n: a.length, mdape: median(a) });
      return (evc = { real: true, n: e.length, train: tr.length, mdape: median(e), within10: e.filter(x => x <= .1).length / e.length, within20: e.filter(x => x <= .2).length / e.length, coverage: cover / e.length, refused, q80: m.q80, byTier: [1, 2, 3].map(t => Object.assign({ tier: t, ar: TIER_AR[t] }, sm(byT[t]))), byCity: Object.keys(byC).filter(id => byC[id].length >= 8).map(id => Object.assign({ id, ar: D[id].ar }, sm(byC[id]))).sort((a, b) => b.n - a.n) });
    }
    const snapshot = cls => cities.filter(c => c.n).map(c => Object.assign({ id: c.id, ar: c.ar }, cityStat(model, c.id, cls))).filter(c => c.n).sort((a, b) => b.n - a.n);

    return { stats: st, rows, cities, zones, fit, core, get model() { return model; }, setRate, valuate, priceMap, evaluate, holdoutSample, snapshot, inputOf, groups: GROUPS };
  })();
  stats.byType.residential = { sale: RL.stats.clean, rent: 0, districts: RL.stats.cities };
  /* --- الأراضي: أسعار رسمية منشورة --- */
  const LD = createLand(LAND, { median, quantile, solve, clamp, letterOf, GRADE, MODEL_AR });
  LD.cities.forEach(c => { if (!D[c.id]) D[c.id] = { id: c.id, ar: c.ar, gov: c.gov, lat: c.lat, lng: c.lng, landOnly: true, pockets: [], zones: [] }; });
  stats.byType.land = { sale: LD.plots.length + Object.keys(LD.IND).length, rent: Object.keys(LD.IND).length, districts: LD.cities.length };

  /* ---------- التقييم ---------- */
  function normalize(inp) {
    const errors = []; inp = inp || {};
    const type = inp.type; if (!TYPES[type]) return { errors: ['نوع العقار غير معروف. القيم المقبولة: ' + Object.keys(TYPES).join('، ')] };
    const d = D[inp.districtId]; if (!d || d.real || d.landOnly) return { errors: ['المنطقة غير معروفة لهذا النوع. اختر منطقة من القائمة (راجع GET /api/v1/meta).'] };
    const f = Object.assign({}, inp.f || {}); const num = (v, def) => (v === '' || v == null || isNaN(+v)) ? def : +v;
    f.usage = clamp(Math.round(num(f.usage, 0)), 0, USAGE[type].length - 1);
    let units = num(inp.units, NaN);
    const lim = { residential: [20, 3000, 'المساحة'], commercial: [10, 20000, 'المساحة'], industrial: [200, 200000, 'مساحة الأرض'], hotel: [10, 2000, 'عدد الغرف'], land: [50, 500000, 'المساحة'] }[type];
    if (!(units >= lim[0] && units <= lim[1])) errors.push(`${lim[2]} يجب أن تكون بين ${lim[0].toLocaleString('en-US')} و${lim[1].toLocaleString('en-US')}.`);
    if (type === 'commercial') { f.floor = clamp(Math.round(num(f.floor, f.usage === 0 ? 0 : 2)), 0, 40); f.finish = clamp(Math.round(num(f.finish, 1)), 0, 2); f.front = f.front ? 1 : 0; f.age = clamp(num(f.age, 5), 0, 100); }
    else if (type === 'industrial') { f.built = num(f.built, units * .5); if (!(f.built >= 0 && f.built <= units * 3)) errors.push('مساحة المباني يجب ألا تتجاوز ثلاثة أمثال مساحة الأرض.'); f.age = clamp(num(f.age, 10), 0, 100); f.power = f.power ? 1 : 0; }
    else if (type === 'hotel') { f.age = clamp(num(f.age, 10), 0, 100); f.nile = f.nile ? 1 : 0; f.adr = num(f.adr, null); f.occ = num(f.occ, null); if (f.occ != null && f.occ > 1) f.occ /= 100; if (f.occ != null && !(f.occ > .05 && f.occ <= 1)) errors.push('نسبة الإشغال يجب أن تكون بين 5% و100%.'); }
    else { f.corner = f.corner ? 1 : 0; f.street = f.street ? 1 : 0; f.util = f.util ? 1 : 0; }
    if (errors.length) return { errors };
    let X = d.X, Y = d.Y, pocket = null;
    if (inp._xy) { X = inp._xy[0]; Y = inp._xy[1]; }
    else if (inp.lat != null && inp.lng != null && !isNaN(+inp.lat) && !isNaN(+inp.lng)) [X, Y] = toXY(+inp.lat, +inp.lng);
    else if (inp.pocketId && P[inp.pocketId] && P[inp.pocketId].districtId === d.id) { pocket = P[inp.pocketId]; X = pocket.X; Y = pocket.Y; }
    return { subj: { type, districtId: d.id, pocketId: pocket ? pocket.id : null, street: String(inp.street || '').slice(0, 120), X, Y, units, f } };
  }
  function similarity(s, r) {
    const km = Math.hypot(s.X - r.X, s.Y - r.Y), a = s.f, b = r.f;
    let pen = .5 * (km / 3) * (km / 3) + .8 * Math.abs(Math.log(s.units / r.units)) + .02 * r.mAgo;
    if (a.usage !== b.usage) pen += .35;
    if (a.finish != null && b.finish != null) pen += .15 * Math.abs(a.finish - b.finish);
    if (a.floor != null && b.floor != null) pen += .03 * Math.abs(a.floor - b.floor);
    if (a.age != null && b.age != null) pen += .01 * Math.abs(a.age - b.age);
    return 100 * Math.exp(-pen);
  }
  function side(s, kind) {
    const m = models[s.type + ':' + kind]; if (!m) return { ok: false, nPool: 0, nInD: 0 };
    const F = FEATS[s.type], inD = m.byD[s.districtId] || []; let widened = false, pool;
    if (inD.length >= 5) pool = m.rows.filter(r => r.districtId === s.districtId || ((r.X - s.X) * (r.X - s.X) + (r.Y - s.Y) * (r.Y - s.Y)) <= 9);
    else { widened = true; const nb = neighbors[s.districtId]; pool = m.rows.filter(r => r.districtId === s.districtId || nb.has(r.districtId)); }
    const fe = m.fe(s.districtId);
    if (pool.length < 5 || fe == null) return { ok: false, nPool: pool.length, nInD: inD.length, widened };
    const xs = F.x(s), lin = dot(m.bf, xs), locS = fe + m.spatial(s.X, s.Y);
    const comps = pool.map(r => ({ r, sim: similarity(s, r) })).sort((a, b) => b.sim - a.sim).slice(0, 8);
    for (const c of comps) { const r = c.r, feC = m.fe(r.districtId); c.adjLog = Math.log(r.ppu) + (lin - dot(m.bf, F.x(r))) - m.bt * r.mAgo / 12 + (locS - ((feC == null ? fe : feC) + r.sp)); }
    const adj = comps.map(c => c.adjLog), med = median(adj);
    return { ok: true, m, hed: Math.exp(m.b0 + lin + locS), comp: Math.exp(wMedian(adj, comps.map(c => c.sim))), comps, sigmaC: Math.max(1.4826 * median(adj.map(v => Math.abs(v - med))), .03), widened, nInD: inD.length, nPool: pool.length, xs, fe, sp: locS - fe };
  }
  const compOut = (c, disc) => { const r = c.r; return { id: r.id, source: SRC[r.source].ar, district: D[r.districtId].ar, sector: P[r.pocketId].ar, units: r.units, desc: describe(r), date: r.date, km: +Math.hypot(c.km || 0, 0).toFixed(1), ask: r.ask, pay: r.pay || null, ppu: Math.round(r.ppu), adjPpu: Math.round(Math.exp(c.adjLog) * (1 - disc)), sim: Math.round(c.sim) }; };

  function valuate(input, o) {
    if (input && input.type === 'land') return LD.valuate(input, o);
    if (input && TYPES[input.type] && TYPES[input.type].real) return RL.valuate(input, o);
    o = o || {}; const nz = normalize(input);
    if (nz.errors) return { ok: false, code: 'invalid', errors: nz.errors };
    const s = nz.subj, type = s.type, T = TYPES[type], d = D[s.districtId];
    const sale = side(s, 'sale');
    if (!sale.ok) return {
      ok: false, code: 'insufficient', type, typeAr: T.ar, district: d.ar,
      reasons: [`عدد سجلات ${T.ar} المتاحة داخل ${d.ar}: ${sale.nInD}، والحد الأدنى لإصدار تقدير هو 5 عقارات مشابهة.`, `بعد توسيع البحث إلى المناطق المجاورة والمتجانسة توفّر ${sale.nPool} سجل فقط.`],
      suggestions: ['إضافة مصادر بيانات تغطي هذا النوع في المنطقة.', 'إحالة الحالة إلى لجنة التقييم لتقدير يدوي بمعاينة ميدانية.']
    };
    for (const c of sale.comps) c.km = Math.hypot(c.r.X - s.X, c.r.Y - s.Y);
    const methods = [
      { key: 'comps', ar: 'مقارنة العقارات المشابهة', ppu: sale.comp * (1 - T.disc), w: 1, note: `${sale.comps.length} حالات بعد تسوية الفروق` },
      { key: 'hedonic', ar: MODEL_AR, ppu: sale.hed * (1 - T.disc), w: 1, note: `مدرَّب على ${sale.m.rows.length.toLocaleString('en-US')} سجل` }
    ];
    const assumptions = [{ label: 'خصم التفاوض من السعر المعلن إلى القيمة السوقية', value: Math.round(T.disc * 100) + '%' }, { label: 'معدل الخصم السنوي لتحويل التقسيط إلى قيمة حالية', value: Math.round(RATE * 100) + '%' }];
    const rs = type === 'hotel' ? null : side(s, 'rent');
    let rentPpu = null;
    if (rs && rs.ok) { for (const c of rs.comps) c.km = Math.hypot(c.r.X - s.X, c.r.Y - s.Y); rentPpu = (.5 * rs.comp + .5 * rs.hed) * (1 - T.rentDisc); }
    let adr = null, occ = null;
    if (type === 'commercial' && rentPpu) {
      methods.forEach(m => m.w = .5);
      methods.push({ key: 'income', ar: 'رسملة الدخل', ppu: rentPpu * 12 * .92 * .88 / .085, w: 1, note: 'إيجار سوقي − شغور 8% − مصروفات 12% ÷ معدل رسملة 8.5%' });
      assumptions.push({ label: 'معدل الرسملة (تجاري وإداري)', value: '8.5%' }, { label: 'الشغور ومصروفات التشغيل', value: '8% و12%' });
    } else if (type === 'hotel') {
      const hc = sale.comps.map(c => c.r.f);
      adr = s.f.adr || median(hc.map(f => f.adr * ADR[s.f.usage] / ADR[f.usage] * (s.f.nile ? 1.15 : 1) / (f.nile ? 1.15 : 1))); occ = s.f.occ || median(hc.map(f => f.occ));
      methods.forEach(m => m.w = .5);
      methods.push({ key: 'income', ar: 'رسملة الدخل الفندقي', ppu: hotelKeyValue(adr, occ), w: 1, note: `سعر الغرفة ${Math.round(adr).toLocaleString('en-US')} جنيه/ليلة × إشغال ${Math.round(occ * 100)}%${s.f.adr ? '' : ' (من العقارات المشابهة)'}` });
      assumptions.push({ label: 'حصة الغرف من الإيراد، هامش التشغيل، معدل الرسملة', value: '65%، 35%، 10%' });
    } else if (type === 'industrial') {
      const lm = models['land:sale'], fe = lm && lm.fe(d.id);
      if (fe != null) {
        const landPpu = Math.exp(lm.b0 + dot(lm.bf, FEATS.land.x({ units: s.units, f: { usage: 2, corner: 0, street: 0, util: 1 } })) + fe + lm.spatial(s.X, s.Y)) * (1 - LAND_SIM_DISC);
        const dep = Math.min(.025 * s.f.age, .6), bld = (s.f.built / s.units) * BUILD_COST[s.f.usage] * (1 - dep);
        methods.forEach(m => m.w = .5);
        methods.push({ key: 'cost', ar: 'التكلفة (أرض + مبانٍ بعد الإهلاك)', ppu: landPpu + bld, w: 1, note: `أرض ${Math.round(landPpu).toLocaleString('en-US')} جنيه/م² + مبانٍ بإهلاك ${Math.round(dep * 100)}%` });
        assumptions.push({ label: 'تكلفة إحلال المتر المبني (مصنع / مخزن)', value: BUILD_COST.map(v => v.toLocaleString('en-US')).join(' / ') + ' جنيه' }, { label: 'معدل الإهلاك السنوي للمباني', value: '2.5% بحد أقصى 60%' });
      }
    }
    let sw = 0, sv = 0; for (const m of methods) { sw += m.w; sv += m.w * m.ppu; }
    const ppu = sv / sw;
    methods.forEach(m => { m.weight = m.w / sw; m.value = m.ppu * s.units; delete m.w; });
    const disagree = Math.max.apply(null, methods.map(m => Math.abs(Math.log(m.ppu / ppu))));
    const sig = Math.max(clamp(.5 * sale.m.sigma + .5 * sale.sigmaC, .04, .35), disagree / 2) * (sale.widened ? 1.3 : 1);
    const market = { value: ppu * s.units, low: ppu * s.units * Math.exp(-1.28 * sig), high: ppu * s.units * Math.exp(1.28 * sig), ppu, spread: sig, methods };

    let rent;
    if (type === 'hotel') {
      const annual = .30 * adr * occ * 365 * s.units;
      rent = { ok: true, annual, monthly: annual / 12, low: annual * Math.exp(-1.28 * sig), high: annual * Math.exp(1.28 * sig), ppuMonthly: annual / 12 / s.units, method: 'نسبة 30% من إيرادات الغرف السنوية ÷ 12 شهرًا (عقد إدارة/إيجار بنسبة من الإيراد)' };
      assumptions.push({ label: 'نسبة الإيجار من إيرادات الغرف', value: '30%' });
    } else if (rentPpu) {
      const sr = clamp(.5 * rs.m.sigma + .5 * rs.sigmaC, .04, .35) * (rs.widened ? 1.3 : 1), monthly = rentPpu * s.units;
      rent = { ok: true, monthly, annual: monthly * 12, low: monthly * 12 * Math.exp(-1.28 * sr), high: monthly * 12 * Math.exp(1.28 * sr), ppuMonthly: rentPpu, method: `متوسط رقمين: إيجار عقارات مشابهة (${rs.comps.length}) وتوقّع النظام من كل الإيجارات المسجّلة`, widened: rs.widened };
      assumptions.push({ label: 'خصم التفاوض على الإيجار المعلن', value: Math.round(T.rentDisc * 100) + '%' });
    } else rent = { ok: false, reason: `لا تتوافر إعلانات إيجار كافية لنوع «${T.ar}» في ${d.ar} أو المناطق المجاورة، لذلك لا يُصدر تقدير إيجاري.` };

    // الموثوقية
    let score = 92; const reasons = [];
    const nIn = sale.nInD; if (nIn >= 20) reasons.push({ ok: true, text: `${nIn} سجل من النوع نفسه داخل المنطقة.` }); else if (nIn >= 5) { score -= 12; reasons.push({ ok: false, text: `عدد السجلات داخل المنطقة محدود (${nIn}).` }); }
    if (sale.widened) { score -= 25; reasons.push({ ok: false, text: 'البيانات داخل المنطقة غير كافية، فتم توسيع البحث إلى مناطق مجاورة ومتجانسة.' }); }
    const sp = Math.round(sig * 100); if (sig <= .12) reasons.push({ ok: true, text: `تشتت الأسعار منخفض (±${sp}%).` }); else if (sig <= .2) { score -= 15; reasons.push({ ok: false, text: `تشتت الأسعار متوسط (±${sp}%).` }); } else { score -= 30; reasons.push({ ok: false, text: `تشتت الأسعار مرتفع (±${sp}%).` }); }
    const rec = median(sale.comps.map(c => c.r.mAgo)); if (rec <= 8) reasons.push({ ok: true, text: `إعلانات العقارات المشابهة حديثة (وسيط عمر الإعلان ${Math.round(rec)} شهر).` }); else { score -= 10; reasons.push({ ok: false, text: `إعلانات العقارات المشابهة قديمة نسبيًا (وسيط ${Math.round(rec)} شهر).` }); }
    const us = (sale.m.byD[d.id] || sale.m.rows).map(r => r.units); if (s.units < quantile(us, .03) || s.units > quantile(us, .97)) { score -= 12; reasons.push({ ok: false, text: 'حجم العقار خارج النطاق المعتاد لبيانات المنطقة.' }); }
    if (disagree > .12) { score -= 10; reasons.push({ ok: false, text: `طرق التقييم متباعدة (حتى ${Math.round(disagree * 100)}% عن المتوسط).` }); } else reasons.push({ ok: true, text: 'طرق التقييم متقاربة.' });
    const avgSim = sale.comps.reduce((a, c) => a + c.sim, 0) / sale.comps.length; if (avgSim < 35) { score -= 10; reasons.push({ ok: false, text: 'درجة تشابه العقارات المشابهة مع العقار منخفضة.' }); }
    score = clamp(Math.round(score), 5, 95);
    const letter = letterOf(score);
    const anch = DATA.anchors.filter(a => a.seg === type && a.sim === d.id && (a.usage == null || a.usage === s.f.usage));

    // أهم العوامل المؤثرة (مقارنةً بالعقار المعتاد في المنطقة)
    const F = FEATS[type], xbar = sale.m.xbar[d.id] || sale.m.xbarAll, factors = [];
    for (const [label, idx] of F.groups) { let v = 0; for (const k of idx) v += sale.m.bf[k] * (sale.xs[k] - xbar[k]); const key = F.keys[idx[0]], flag = idx.length === 1 && ['front', 'power', 'nile', 'corner', 'street', 'util'].includes(key); factors.push({ label: flag ? `${label}: ${sale.xs[idx[0]] ? 'نعم' : 'لا'}` : idx.includes(F.keys.indexOf('shop')) || key === 'zCom' || key === 'wh' || key === 'star4' ? `${label}: ${USAGE[type][s.f.usage]}` : label, pct: Math.exp(v) - 1 }); }
    factors.push({ label: 'موقع العقار داخل المنطقة', pct: Math.exp(sale.sp) - 1 });
    factors.push({ label: `${d.ar} مقارنةً بمتوسط القاهرة الكبرى`, pct: Math.exp(sale.fe - sale.m.feMean) - 1 });
    factors.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));

    const srcAgg = {}; const allComps = sale.comps.concat(rs && rs.ok ? rs.comps : []);
    for (const c of allComps) { const a = srcAgg[c.r.source] = srcAgg[c.r.source] || { name: SRC[c.r.source].ar, count: 0, latest: '' }; a.count++; if (c.r.date > a.latest) a.latest = c.r.date; }
    return {
      ok: true, asOf: SNAPSHOT, type, typeAr: T.ar, unit: T.unit, units: s.units,
      district: { id: d.id, ar: d.ar, gov: d.gov }, sector: s.pocketId ? P[s.pocketId].ar : null, street: s.street,
      summary: `${describe(s)} — ${s.units.toLocaleString('en-US')} ${T.unit} — ${d.ar}`, subject: s, widened: sale.widened,
      evidence: 'sim', market, rent, confidence: { score, letter, grade: GRADE[letter][0], gradeAr: GRADE[letter][1], reasons }, fieldVisit: letter === 'D',
      anchors: anch.length ? { ours: [{ label: 'التقدير التجريبي لهذا العقار (قيمة سوقية بعد خصم التفاوض)', value: Math.round(ppu) }], items: anch } : null,
      factors: factors.filter(f => Math.abs(f.pct) >= .005).slice(0, 7),
      comparables: sale.comps.map(c => compOut(c, T.disc)), rentComparables: rs && rs.ok ? rs.comps.slice(0, 5).map(c => compOut(c, T.rentDisc)) : [],
      sources: Object.values(srcAgg).sort((a, b) => b.count - a.count), assumptions
    };
  }

  /* ---------- الخريطة السعرية والمناطق المتجانسة ---------- */
  const mapCache = {};
  function priceMap(type, kind, cls) {
    if (type !== 'land' && TYPES[type].real) return RL.priceMap(kind, cls);
    const use = type === 'land' ? (LD.USES[+cls] && cls !== '' ? +cls : 1) : '', key = type + ':' + kind + use; if (mapCache[key]) return mapCache[key];
    if (type === 'land') return (mapCache[key] = buildMap({ type, kind, real: false, official: true, cls: String(use), clsAr: kind === 'rent' ? LD.USES[2] : LD.USES[use], unit: 'م²', min: { place: 1, city: 1 }, placeName: () => '' }, LD.mapRows(kind, use), id => LD.CITY[id], null));
    const m = models[key];
    return (mapCache[key] = buildMap({ type, kind, real: false, unit: TYPES[type].unit, placeName: id => P[id].ar }, m ? m.rows : [], id => D[id], pid => toLatLng(P[pid].X, P[pid].Y)));
  }
  /* ---------- قياس الدقة على عينة اختبار معزولة ---------- */
  const inputOf = r => ({ type: r.type, districtId: r.districtId, units: r.units, f: r.f, _xy: [r.X, r.Y] });
  let evalCache = null;
  function evaluate() {
    if (evalCache) return evalCache;
    const acc = {}; for (const t of Object.keys(TYPES)) acc[t] = { sale: [], rent: [], refused: 0 };
    for (const r of rows) {
      if (!r.test || TYPES[r.type].real) continue; const v = valuate(inputOf(r));
      if (!v.ok) { acc[r.type].refused++; continue; }
      if (r.kind === 'sale') acc[r.type].sale.push(Math.abs(v.market.ppu / r.true - 1)); else if (v.rent.ok) acc[r.type].rent.push(Math.abs(v.rent.ppuMonthly / r.true - 1));
    }
    const sm = e => e.length ? { n: e.length, mdape: median(e), within10: e.filter(x => x <= .1).length / e.length, within20: e.filter(x => x <= .2).length / e.length } : null;
    const out = { byType: {}, all: sm([].concat.apply([], Object.values(acc).map(a => a.sale))) };
    for (const t in acc) out.byType[t] = { sale: sm(acc[t].sale), rent: sm(acc[t].rent), refused: acc[t].refused };
    out.real = RL.evaluate(); out.byType.residential = { sale: out.real, rent: null, refused: out.real.refused };
    out.land = LD.evaluate(); out.byType.land = { sale: out.land, rent: null, refused: out.land.refused };
    return (evalCache = out);
  }

  (function logStart() {
    const rs = RL.stats;
    log('تحديث بيانات السوق الفعلية (سكني)', `${rs.raw.toLocaleString('en-US')} إعلان من المصدر المرخّص: ${rs.clean} إعلان صالح للحساب (${rs.cash} كاش و${rs.installments} تقسيط حُوِّل إلى كاش).`, 'محرك البيانات', SNAPSHOT + 'T03:00:00.000Z');
    log('تحديث السجلات التجريبية', `تنقية ${stats.raw.toLocaleString('en-US')} سجل تجريبي: حذف ${stats.duplicates} تكرار و${stats.outliers} قيمة شاذة.`, 'محرك البيانات', SNAPSHOT + 'T03:05:00.000Z');
    log('إعادة تدريب النماذج', `نموذج السكني على ${rs.clean} إعلان فعلي، ونموذج الأراضي على ${LD.rows.length} قطعة من طروحات رسمية، و${Object.keys(models).length - 1} نماذج تجريبية على ${stats.train.toLocaleString('en-US')} سجل.`, 'محرك التقييم', SNAPSHOT + 'T03:20:00.000Z');
  })();

  /* ---------- اختبار الدقة على عقارات معلومة القيمة ----------
     المدخل جدول منسوخ من Excel أو CSV. القيمة إجمالي العقار، وأساسها: صفقة/مزاد/تقييم معتمد، أو سعر عرض، أو إيجار شهري. */
  const KNOWN_COLS = [['kind', /نوع|^type|unit type/i], ['usage', /استخدام|usage/i], ['zone', /كمبوند|مجم[ّ]?ع|حي|compound|zone/i], ['city', /مدينة|منطقة|city/i], ['units', /مساحة|area/i], ['bath', /حم[ّ]?ام|bath/i], ['bed', /غرف|bed/i], ['finish', /تشطيب|finish/i], ['basis', /أساس|اساس|basis/i], ['value', /قيمة|سعر|value|price/i], ['source', /مصدر|source/i]];
  const KNOWN_ORDER = ['kind', 'city', 'zone', 'units', 'bed', 'bath', 'finish', 'value', 'basis', 'source'];
  const KNOWN_KINDS = [[/^(قطعة )?(أرض|ارض|أراض|اراض|land)/i, 'land', t => /مخازن|مخزن|لوجست/.test(t) ? 3 : /تجار|إدار|ادار/.test(t) ? 1 : /صناع/.test(t) ? 2 : /مدرس|حضان|طبي|ناد|خدم/.test(t) ? 4 : /عمراني/.test(t) ? 5 : /بلوك/.test(t) ? 6 : 0], [/فندق|hotel/i, 'hotel', t => /5|خمس/.test(t) ? 2 : /3|ثلاث/.test(t) ? 0 : 1], [/مصنع|صناع|factory/i, 'industrial', () => 0], [/مخزن|warehouse/i, 'industrial', () => 1], [/محل|صيدلية|shop|retail/i, 'commercial', () => 0], [/مقر|مبنى إدار|headquarter/i, 'commercial', () => 2], [/مكتب|إدار|ادار|عيادة|office/i, 'commercial', () => 1], [/تاون|توين|town|twin/i, 'residential', () => 2], [/دوبلكس|بنتهاوس|duplex|penthouse/i, 'residential', () => 1], [/فيلا|villa/i, 'residential', () => 3], [/شاليه|chalet/i, 'residential', () => 4], [/شقة|شقه|استوديو|سكن|apartment|studio|flat/i, 'residential', () => 0]];
  const kNorm = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '').replace(/[^a-z0-9ء-ي]/g, '');
  const kNum = s => { const t = String(s || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٬\s]/g, '').replace(/٫/g, '.'), m = t.match(/-?\d+(\.\d+)?/); return m ? +m[0] * (/مليون|million/i.test(t) ? 1e6 : /ألف|الف/.test(t) ? 1e3 : 1) : null; };
  function splitRow(line, sep) { const out = []; let f = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"') { if (line[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === sep) { out.push(f); f = ''; } else f += c; } out.push(f); return out.map(x => x.trim()); }
  function parseKnown(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n').filter(l => l.trim()), rows = [], errors = [];
    if (!lines.length) return { rows, errors };
    const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',', head = splitRow(lines[0], sep);
    let cols = head.map(h => { const m = KNOWN_COLS.find(c => c[1].test(h)); return m ? m[0] : null; });
    const hasHead = cols.filter(Boolean).length >= 3 && cols.includes('value') && kNum(head[cols.indexOf('value')]) == null; if (!hasHead) cols = KNOWN_ORDER;
    lines.slice(hasHead ? 1 : 0, 501).forEach((l, i) => {
      const line = i + (hasHead ? 2 : 1), cell = {}; splitRow(l, sep).forEach((v, k) => { if (cols[k] && cell[cols[k]] == null) cell[cols[k]] = v; });
      const fail = why => errors.push({ line, why }), kt = [cell.kind, cell.usage].filter(Boolean).join(' '), kd = KNOWN_KINDS.find(k => k[0].test(kt));
      if (!kd) return fail(`نوع العقار غير مفهوم: «${kt || 'فارغ'}»`);
      const type = kd[1], real = !!TYPES[type].real, cn = kNorm(cell.city), value = kNum(cell.value), units = kNum(cell.units);
      if (!cn) return fail('المدينة أو المنطقة ناقصة');
      const pool = type === 'land' ? LD.cities.map(c => ({ c, n: [c.ar].concat(c.alt || [], (RL.cities.find(x => x.id === c.id) || {}).aliases || []) })) : real ? RL.cities.map(c => ({ c, n: [c.ar, c.key].concat(c.aliases) })) : districts.map(c => ({ c, n: [c.ar].concat(ALIASES[c.id] || []) }));
      let best = null; for (const p of pool) for (const n of p.n) { const k = kNorm(n); if ((cn === k || cn.includes(k) || (cn.length >= 4 && k.includes(cn))) && (!best || (cn === k) > best.x || ((cn === k) === best.x && k.length > best.l))) best = { c: p.c, x: cn === k, l: k.length }; }
      if (!best) return fail(`«${cell.city}» خارج نطاق ${real ? 'المدن السكنية المتاحة' : 'مناطق المحاكاة'}`);
      if (!(units > 0)) return fail('المساحة ناقصة أو غير رقمية');
      if (!(value > 0)) return fail('القيمة ناقصة أو غير رقمية');
      const zn = kNorm(cell.zone), zone = real && type !== 'land' && zn ? best.c.zones.find(z => [z.ar, z.name].some(n => kNorm(n) === zn)) || best.c.zones.find(z => [z.ar, z.name].some(n => kNorm(n).length >= 4 && (zn.includes(kNorm(n)) || (zn.length >= 4 && kNorm(n).includes(zn))))) : null;
      const ft = String(cell.finish || ''), finish = /فاخر|لوكس|lux/i.test(ft) ? 3 : /نصف|نص|semi/i.test(ft) ? 1 : /بدون|محارة|core|unfinish/i.test(ft) ? 0 : /كامل|متشطب|full/i.test(ft) ? 2 : -1;
      const basis = /[إا]يجار|rent/i.test(cell.basis || '') ? 'rent' : /عرض|معلن|ask|list/i.test(cell.basis || '') ? 'ask' : 'deal';
      const f = type === 'land' ? { usage: kd[2](kt) } : real ? { usage: kd[2](kt), bed: kNum(cell.bed), bath: kNum(cell.bath), finish, completion: 0, comp: zone && zone.compound ? 1 : 0 } : Object.assign({}, REF[type].f, { usage: kd[2](kt) }, finish >= 0 && type === 'commercial' ? { finish: Math.min(finish, 2) } : {});
      rows.push({ line, input: { type, districtId: best.c.id, pocketId: zone ? zone.id : null, units, f }, value, basis, source: cell.source || '', zoneMissed: !!(real && zn && !zone) });
    });
    return { rows, errors };
  }
  function scoreKnown(rows) {
    const items = rows.map(r => {
      const v = valuate(r.input, { model: r.model, noCheck: r.noCheck, skipSrc: r.skipSrc, anyPlace: r.anyPlace }), T = TYPES[r.input.type], base = { line: r.line, value: r.value, basis: r.basis, source: r.source, zoneMissed: r.zoneMissed, input: r.input, evidence: T.real ? 'real' : 'sim' };
      if (!v.ok) return Object.assign(base, { ok: false, why: v.code === 'insufficient' ? 'بيانات غير كافية لإصدار تقدير' : v.errors[0] });
      if (r.basis === 'rent' && (!v.rent.ok || v.rent.low == null)) return Object.assign(base, { ok: false, summary: v.summary, why: 'لا يتوافر تقدير إيجاري' });
      const k = r.basis === 'ask' ? 1 / (1 - T.disc) : 1, g = r.basis === 'rent' ? [v.rent.monthly, v.rent.low / 12, v.rent.high / 12] : [v.market.value * k, v.market.low * k, v.market.high * k];
      return Object.assign(base, { ok: true, summary: v.summary, sector: v.sector, letter: v.confidence.letter, est: g[0], low: g[1], high: g[2], err: g[0] / r.value - 1, inside: r.value >= g[1] && r.value <= g[2] });
    });
    const sum = a => { const e = a.map(x => Math.abs(x.err)); return a.length ? { n: a.length, mdape: median(e), bias: median(a.map(x => x.err)), within10: e.filter(x => x <= .1).length / a.length, within20: e.filter(x => x <= .2).length / a.length, coverage: a.filter(x => x.inside).length / a.length } : null; };
    const good = items.filter(x => x.ok);
    return { items, refused: items.length - good.length, real: sum(good.filter(x => x.evidence === 'real')), sim: sum(good.filter(x => x.evidence === 'sim')) };
  }

  /* ---------- موجّه واجهات التكامل: يستخدمه خادم Node وتجربة «جرّب» في المتصفح ---------- */
  const meta = () => ({ snapshot: SNAPSHOT, dataset: DATA.meta, types: Object.keys(TYPES).map(k => ({ id: k, ar: TYPES[k].ar, unit: TYPES[k].unit, usages: USAGE[k], evidence: TYPES[k].official ? 'official' : TYPES[k].real ? 'real' : 'simulated' })), landCities: LD.cities.map(c => ({ id: c.id, ar: c.ar, governorate: c.gov, prices: c.n })), finish: FINISH, completion: COMPLETION, view: VIEW,
    cities: RL.cities.map(c => ({ id: c.id, ar: c.ar, governorate: c.gov, listings: c.n, zones: c.zones.map(z => ({ id: z.id, name: z.ar, listings: z.byCity[c.id] })) })), districts: districts.map(d => { const [lat, lng] = [d.lat, d.lng]; return { id: d.id, ar: d.ar, governorate: d.gov, lat, lng, sectors: d.pockets.map(p => { const ll = toLatLng(p.X, p.Y); return { id: p.id, ar: p.ar, lat: +ll[0].toFixed(4), lng: +ll[1].toFixed(4) }; }) }; }) });
  function publicValuation(v) { if (!v.ok) return v; const c = Object.assign({}, v); delete c.subject; return c; }
  const publicReference = r => ({ available: r.ok, value: r.ok ? Math.round(r.value) : null, perUnit: r.ok ? Math.round(r.ppu) : null, status: r.ok ? r.status : null, differenceFromMarket: r.ok ? +r.gap.toFixed(4) : null, depreciation: r.dep ? +r.dep.pct.toFixed(4) : null, missingReferences: r.need.map(x => x.need), missingInputs: r.ask.map(x => x.text), sources: r.used.map(x => ({ item: x.ar, value: x.value, unit: x.unit, source: x.source, url: x.url, date: x.date, status: x.status })) });
  function handle(method, path, query, body) {
    query = query || {}; const p = path.replace(/\/+$/, ''); const bad = (status, error) => ({ status, json: { error } });
    const type = query.type || 'residential', kind = query.kind === 'rent' ? 'rent' : 'sale';
    if (method === 'GET' && p === '/api/v1/health') return { status: 200, json: { status: 'ok', snapshot: SNAPSHOT, records: { real: RL.stats.clean, land: stats.byType.land.sale, simulated: stats.clean }, models: Object.keys(models).filter(k => k !== 'land:sale').length + 2, evidence: { residential: 'real', land: 'official', others: 'simulated' } } };
    if (method === 'GET' && p === '/api/v1/meta') return { status: 200, json: meta() };
    if (method === 'POST' && p === '/api/v1/valuations') { const v = valuate(body); if (v.ok) log('طلب تقييم عبر واجهة التكامل', v.summary, 'نظام خارجي'); const o = publicValuation(v), b = (body && body.building) || {}; if (v.ok && v.type === 'residential') { o.reference = publicReference(reference(v, { year: b.yearBuilt, cond: b.condition, view: b.view })); o.olderPrices = oldMarket(v).map(x => ({ month: x.month, medianPerUnit: x.med, value: Math.round(x.value), records: x.n, source: x.src })); } return { status: v.ok ? 200 : v.code === 'invalid' ? 400 : 422, json: o }; }
    if (method === 'GET' && p === '/api/v1/reference-tables') return { status: 200, json: { rule: 'لا يدخل الحساب رقم بلا مصدر وتاريخ. النظام لا يقترح هذه الأرقام: مصدرها جهة خارجية، وتعتمدها اللجنة.', groups: REF_GROUPS.map(g => ({ id: g.id, ar: g.ar, rows: refRows().filter(r => r.group === g.id).map(r => ({ key: r.key, ar: r.ar, cityId: r.cityId || undefined, place: r.place || undefined, basis: r.basis || undefined, value: r.value, unit: r.unit, status: r.status, source: r.source || null, url: r.url || null, date: r.date || null, dateType: r.date ? (r.seen ? 'accessed' : 'published') : null, enteredBy: r.enteredBy || null, approvedBy: r.by || null, approvedAt: r.approvedAt || null, note: r.hint || null })) })) } };
    if (method === 'POST' && p === '/api/v1/reference-tables/land') {
      const b = body || {}, by = String(b.entity || '').trim().slice(0, 200); if (by.length < 3) return bad(400, 'اكتب اسم الجهة المرسلة في entity.'); if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 5000) return bad(400, 'أرسل rows: من سطر واحد إلى 5000 سطر.');
      const r = landRows(b.rows.map((x, i) => { x = x || {}; return { line: i + 1, c: { gov: x.governorate, city: x.city, place: x.place, price: x.pricePerMeter, basis: x.basis, date: x.date, source: x.source, url: x.url } }; }), by);
      return { status: r.added || r.dup ? 201 : 400, json: { saved: r.added, unchanged: r.dup, status: 'review', note: 'الأرقام تنتظر اعتماد اللجنة.', needAttention: r.flagged, errors: r.errors } };
    }
    if (method === 'GET' && p === '/api/v1/price-map') {
      if (!TYPES[type]) return bad(400, 'نوع العقار غير معروف.');
      if (query.unitType && (type !== 'residential' || !UNIT_CLS[query.unitType])) return bad(400, 'نوع الوحدة غير معروف. المتاح للسكني فقط: ' + Object.keys(UNIT_CLS).join('، '));
      const m = priceMap(type, kind, type === 'land' ? query.usage || '' : query.unitType), st = x => ({ medianPerUnit: x.ok === false ? null : Math.round(x.med), p25: x.ok === false ? null : Math.round(x.p25), p75: x.ok === false ? null : Math.round(x.p75), records: x.n }), nm = id => m.places.find(x => x.id === id).ar;
      if (query.gov && !m.govs.some(g => g.id === query.gov)) return bad(404, 'لا توجد بيانات لهذه المحافظة.');
      const inG = c => !query.gov || c.gov === query.gov, cs = m.cities.filter(inG), ids = new Set(cs.map(c => c.id));
      return { status: 200, json: { type, kind, unitType: query.unitType || 'all', unit: m.unit, basis: 'median', asOf: SNAPSHOT, usage: m.official ? m.clsAr : undefined, evidence: m.official ? 'official' : m.real ? 'real' : 'simulated', derivedFrom: m.derived || undefined, minRecords: m.min,
        governorates: m.govs.filter(g => !query.gov || g.id === query.gov).map(g => Object.assign({ name: g.ar }, st(g))), cities: cs.map(c => Object.assign({ id: c.id, name: c.ar, governorate: c.gov }, st(c))),
        places: m.places.filter(x => ids.has(x.cityId)).map(x => Object.assign({ id: x.id, name: x.ar, cityId: x.cityId, zoneId: x.zone, lat: x.lat, lng: x.lng }, st(x))), zones: m.zones.filter(z => ids.has(z.cityId)).map(z => Object.assign({ id: z.id, name: z.name, priceBand: m.breaks.length ? (b => ({ level: b.no + 1, from: b.from, to: b.to }))(m.bandOf(z.med)) : null, cityId: z.cityId, members: z.places.map(nm) }, st(z))) } };
    }
    if (method === 'GET' && p === '/api/v1/market-anchors') return { status: 200, json: { verifiedOn: DATA.meta.anchorsVerified, note: 'مؤشرات منشورة للمقارنة فقط؛ لا تدخل في تدريب النموذج.', anchors: DATA.anchors.map(a => ({ source: a.src, date: a.date, segment: a.seg, area: a.ar, value: a.value, unit: 'EGP/m2', sample: a.n, basis: a.basis, url: a.url })) } };
    if (method === 'GET' && p === '/api/v1/price-points') { const c = query.cityId; if (c && !(D[c] && D[c].real)) return bad(404, 'المدينة غير معروفة.'); return { status: 200, json: { note: 'أسعار متر من مصادر أخرى للمقارنة ومتابعة التغيّر. لا تدخل في حساب القيمة.', points: points().filter(x => !c || x.cityId === c).map(x => ({ source: x.src, url: x.url || null, month: x.month, cityId: x.cityId, place: x.place || null, unitType: x.cls, medianPerUnit: x.med, p25: x.lo, p75: x.hi, records: x.n })) } }; }
    if (method === 'GET' && p === '/api/v1/rents') return { status: 200, json: { note: 'إيجار شهري للوحدة كلها بالجنيه. الوحدات إعلانات إيجار منشورة، والمتوسطات تقديرية بلا مساحة. يدخل الحساب غير المفروش فقط.', minimum: { place: MAP_MIN.place, city: MAP_MIN.city }, units: rentList(), averages: rentAvg(), contracts: contractStat() } };
    if (method === 'POST' && p === '/api/v1/rent-estimates') { const b = body || {}, r = rentEstimate({ cityId: b.cityId, place: b.place, house: b.unitType === 'house', area: b.area, fur: { furnished: 'yes', partly: 'partly' }[b.furnished] || '', fin: b.luxuryFinish ? 'ultra' : '', elev: b.elevator === false ? 'no' : '', floor: b.floor, comp: b.compound == null ? null : b.compound ? 1 : 0, first: b.firstUse, kit: b.equippedKitchen, maid: b.maidRoom, garden: b.privateGarden, gym: b.sharedGym, pool: b.privatePool }); return r.ok ? { status: 200, json: { monthlyRent: Math.round(r.monthly), range: [Math.round(r.low), Math.round(r.high)], base: { description: r.baseLabel, rent: Math.round(r.base) }, adjustments: r.steps.map(s => ({ item: s.label, percent: +(s.pct * 100).toFixed(1), listings: s.n, rentAfter: Math.round(s.value) })), listings: r.n, testMedianError: r.test.med, month: r.month, source: r.src, url: r.url, notes: r.notes } } : bad(422, r.reason); }
    if (method === 'GET' && p === '/api/v1/building-materials') return { status: 200, json: { months: matMonths().map(m => ({ month: m.month, source: m.src, url: m.url || (m.links[0] || [])[0] || null, prices: MATS.items.filter(x => m.p[x.id]).map(x => ({ id: x.id, name: x.ar, unit: x.unit, price: +m.p[x.id].toFixed(2), computed: !!(m.calc && m.calc[x.id]) })) })) } };
    if (method === 'POST' && p === '/api/v1/building-materials') { const b = body || {}, r = addMaterials({ month: b.month, source: b.source, url: b.url, by: b.entity, prices: b.prices, confirm: b.confirm === true }); return r.ok ? { status: 201, json: { saved: r.n } } : bad(400, r.errors.join(' ')); }
    if (method === 'GET' && p === '/api/v1/quality') { const a = qualityAsk(), o = x => ({ records: x.n, medianRatio: x.ok ? +x.ratio.toFixed(3) : null, cod: x.ok ? +x.cod.toFixed(1) : null, prd: x.ok ? +x.prd.toFixed(3) : null }); return { status: 200, json: { basis: 'أسعار عرض لا أسعار بيع', standard: { source: 'IAAO Standard on Ratio Studies (2013)', url: IAAO.url, codResidentialMax: IAAO.cod.residential, prd: IAAO.prd }, all: o(a.all), byUnitType: a.byCls.map(x => Object.assign({ unitType: x.cls }, o(x))) } }; }
    if (method === 'GET' && p === '/api/v1/requests') return { status: 200, json: { statuses: REQ_ST, requests: workList().map(x => ({ id: x.id, decisionId: x.decisionId, property: x.summary, status: x.status, estimate: Math.round(x.estimate), approved: x.approved, documents: x.docs && { received: x.docs[0], required: x.docs[1] }, objectionDue: x.due, attention: x.watch || null, sentAt: x.q && x.q.sent ? x.q.sent.at : null, returnedFor: x.q && x.q.back ? x.q.back.why : null, history: x.log })) } };
    if (method === 'GET' && p === '/api/v1/decisions') return { status: 200, json: state.decisions.map(d => Object.assign({}, d, { refSnap: undefined })) };
    if (method === 'POST' && p === '/api/v1/decisions') {
      const v = valuate(body && body.property); if (!v.ok) return { status: 422, json: v };
      const approved = +(body.approved); if (!(approved > 0)) return bad(400, 'أرسل القيمة المعتمدة في الحقل approved كرقم أكبر من صفر.');
      if (person(body.by).length < 2) return bad(400, 'أرسل اسم عضو اللجنة الذي أخذ القرار في الحقل by.');
      return { status: 201, json: addDecision({ by: person(body.by), type: v.type, districtId: v.district.id, summary: v.summary, estimate: v.market.value, approved, reason: body.reason || 'عبر واجهة التكامل', notes: body.notes, user: true }) };
    }
    if (method === 'GET' && p === '/api/v1/objections') return { status: 200, json: { rule: { daysToObject: OBJ_DAYS.file, daysToDecide: OBJ_DAYS.decide, reasons: OBJ_REASONS }, objections: state.decisions.filter(d => d.objection).map(objectionOut) } };
    if (method === 'POST' && (p === '/api/v1/objections' || p === '/api/v1/objections/resolve')) {
      const r = (p === '/api/v1/objections' ? addObjection : resolveObjection)(body && body.decisionId, body);
      return r.ok ? { status: p === '/api/v1/objections' ? 201 : 200, json: objectionOut(r.decision) } : bad(decOf(body && body.decisionId) ? 400 : 404, r.error);
    }
    if (method === 'GET' && p === '/api/v1/audit-log') return { status: 200, json: state.audit };
    if (method === 'POST' && p === '/api/v1/listings/parse') return { status: 200, json: parseListing(body && body.text, districts, RL.cities, rateNow(), LD.cities) };
    if (method === 'POST' && p === '/api/v1/accuracy-tests') {
      const t = parseKnown(body && body.table); if (!t.rows.length) return { status: 400, json: { error: 'لم يُقرأ أي صف صالح. أرسل الجدول نصًا في الحقل table، وصفه الأول عناوين الأعمدة.', errors: t.errors } };
      const s = scoreKnown(t.rows); return { status: 200, json: { real: s.real, simulated: s.sim, refused: s.refused, errors: t.errors, items: s.items.map(x => { const c = Object.assign({}, x); delete c.input; return c; }) } };
    }
    return bad(404, 'المسار غير موجود. راجع قائمة المسارات في GET /api/v1/meta أو صفحة واجهات التكامل.');
  }

  return {
    SNAPSHOT, TYPES, USAGE, FINISH, COMPLETION, VIEW, SOURCES, RATE, DATA, real: RL, cities: RL.cities, land: LD, landCities: LD.cities,
    districts, D, P, stats, models, state, toXY,
    valuate, priceMap, evaluate, points, checkPoint, extraPlaces, priceSeries, addMonthly, addContracts, contractStat, rentList, rentAvg, avgRentOf, rentPlaces, rentCities, rentFactors, rentEstimate, RENTM, MATS, matMonths, readBulletin, addMaterials, buildProposal, sendProposal, updates, oldMarket, priceMonths, priceAt, ymAr, qualityOf, qualityAsk, qualityDeals, saveRequest, sendRequest, returnRequest, decideRequest, linkDecision, workList, pastDecisions, reqOf, reqName, setDoc, adoptDecisions, removeRequest, agreed, outcomeAr, REQ_ST, DOCS, docsFor, INSPECT, IAAO, MAP_MIN, clsOfUnit, addDecision, addObjection, resolveObjection, OBJ_REASONS, log, handle, meta, parseKnown, scoreKnown, REF_GROUPS, COND, refRows, refAt, refKey, refPlaces, refCheck, refProof, addLand, LAND_BASIS, setRef, approveRef, unapproveRef, resetRef, UNIT_CLS, reference, condRatio, badYear,
    parseListing: t => parseListing(t, districts, RL.cities, rateNow(), LD.cities), cashEq: (price, pay) => cashEq(price, pay, rateNow()), rateNow, describe
  };
}

return { createEngine, parseListing, pvRatio, cashEq, SNAPSHOT };
});
