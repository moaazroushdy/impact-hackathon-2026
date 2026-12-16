/* يحوّل ملف الإعلانات الفعلية (CSV) إلى web/data-real.js الذي يحمّله المحرك.
   يُسقط عمدًا الحقول التي لا يحتاجها التقييم: عنوان الإعلان، العنوان التفصيلي، اسم الوسيط، الرابط، وحقول الهاتف.
   التشغيل: node tools/build-real-data.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'data-src', 'egypt_real_estate_listings_1000.csv');
const OUT = path.join(ROOT, 'web', 'data-real.js');

const A = require('../web/ads-import.js').read(fs.readFileSync(SRC, 'utf8')); if (!A.ok) { console.error('أعمدة ناقصة: ' + A.missing.join('، ')); process.exit(1); }

// مؤشرات منشورة جرى التحقق من وجود أرقامها في صفحات مصادرها يوم 2026-12-14
const ANCHORS = [
  { src: 'Tarteel Market Index', date: '2026-12-01', seg: 'residential', city: null, ar: 'مصر — المشروعات الجديدة', value: 83377, n: '868 مشروعًا', basis: 'أسعار المطورين المعلنة', url: 'https://www.tarteelestate.com/en/blog/market-report-2026-12' },
  { src: 'Tarteel Market Index', date: '2026-12-01', seg: 'residential', city: 'New Cairo', ar: 'القاهرة الجديدة — مشروعات جديدة', value: 78340, n: '211 مشروعًا', basis: 'أسعار المطورين المعلنة', url: 'https://www.tarteelestate.com/en/blog/market-report-2026-12' },
  { src: 'Tarteel Market Index', date: '2026-12-01', seg: 'residential', city: 'Sheikh Zayed', ar: 'الشيخ زايد — مشروعات جديدة', value: 85000, n: '118 مشروعًا', basis: 'أسعار المطورين المعلنة', url: 'https://www.tarteelestate.com/en/blog/market-report-2026-12' },
  { src: 'Tarteel Market Index', date: '2026-12-01', seg: 'residential', city: 'New Capital', ar: 'العاصمة الإدارية — مشروعات جديدة', value: 65192, n: '163 مشروعًا', basis: 'أسعار المطورين المعلنة', url: 'https://www.tarteelestate.com/en/blog/market-report-2026-12' },
  { src: 'Tarteel Market Index', date: '2026-12-01', seg: 'residential', city: 'North Coast', ar: 'الساحل الشمالي — مشروعات جديدة', value: 111601, n: '86 مشروعًا', basis: 'أسعار المطورين المعلنة', url: 'https://www.tarteelestate.com/en/blog/market-report-2026-12' },
  { src: 'Touch It Property', date: '2026-12-13', seg: 'residential', city: 'New Cairo', ar: 'القاهرة الجديدة — وسيط سعر العرض', value: 88700, n: '2,892 وحدة', basis: 'مطوّر 91,800 · إعادة بيع 83,800', url: 'https://touchitproperty.com/en/blog/egypt-property-market-report-2026/' },
  { src: 'Touch It Property', date: '2026-12-13', seg: 'residential', city: 'New Capital', ar: 'العاصمة الإدارية — وسيط سعر العرض', value: 52100, n: '1,017 وحدة', basis: 'مطوّر 52,900 · إعادة بيع 48,700', url: 'https://touchitproperty.com/en/blog/egypt-property-market-report-2026/' },
  { src: 'Touch It Property', date: '2026-12-13', seg: 'residential', city: 'Sheikh Zayed', ar: 'الجيزة (غرب القاهرة) — وسيط سعر العرض', value: 91000, n: '1,759 وحدة', basis: 'مطوّر 105,700 · إعادة بيع 78,900', url: 'https://touchitproperty.com/en/blog/egypt-property-market-report-2026/' },
  { src: 'Touch It Property', date: '2026-12-13', seg: 'residential', city: '6th of October', ar: 'الجيزة (غرب القاهرة) — وسيط سعر العرض', value: 91000, n: '1,759 وحدة', basis: 'مطوّر 105,700 · إعادة بيع 78,900', url: 'https://touchitproperty.com/en/blog/egypt-property-market-report-2026/' },
  { src: 'Ahlan Homes', date: '2026-12-14', seg: 'residential', city: 'New Cairo', ar: 'القاهرة الجديدة — شقق', value: 74488, n: '1,734 وحدة', basis: 'وسيط سعر العرض', url: 'https://www.ahlanhomes.com/price-index' },
  { src: 'Ahlan Homes', date: '2026-12-14', seg: 'residential', city: 'Sheikh Zayed', ar: 'الشيخ زايد — شقق', value: 64513, n: '433 وحدة', basis: 'وسيط سعر العرض', url: 'https://www.ahlanhomes.com/price-index' },
  { src: 'Ahlan Homes', date: '2026-12-14', seg: 'commercial', usage: 1, sim: 'nc', ar: 'القاهرة الجديدة — مكاتب', value: 182091, n: '384 وحدة', basis: 'وسيط سعر العرض', url: 'https://www.ahlanhomes.com/price-index' },
  { src: 'Ahlan Homes', date: '2026-12-14', seg: 'commercial', usage: 0, sim: 'nc', ar: 'القاهرة الجديدة — محلات تجارية', value: 263063, n: '261 وحدة', basis: 'وسيط سعر العرض', url: 'https://www.ahlanhomes.com/price-index' },
  { src: 'هيئة المجتمعات العمرانية (المنصة العقارية الرسمية)', date: '2025-07-13', seg: 'land', usage: 1, sim: 'nc', ar: 'القاهرة الجديدة — أرض تجارية إدارية (قطعة B3)', value: 46435, n: 'قطعة 3,656 م²', basis: 'سعر طرح رسمي', url: 'https://blogs.realestate.gov.eg/news/investment-opportunity-for-sale-in-new-cairo-for-commercial-and-administrative-use/' }
];

const data = {
  meta: {
    dataset: 'elsiddik/egypt-real-estate-prices-compounds-2026', host: 'Hugging Face', license: 'CC-BY-4.0',
    url: 'https://huggingface.co/datasets/elsiddik/egypt-real-estate-prices-compounds-2026', modified: process.env.ADS_MODIFIED || '2026-11-05', retrieved: process.env.ADS_RETRIEVED || '2026-12-14',
    note: 'أسعار عرض منشورة على منصات إعلانات عقارية، وليست صفقات منفذة. لا يحتوي الملف على أسماء أو هواتف.', anchorsVerified: '2026-12-14'
  },
  cols: A.cols, portals: A.portals, types: A.types, cities: A.cities, districts: A.districts, compounds: A.compounds, dates: A.dates,
  rows: A.rows, anchors: ANCHORS
};
const js = `/* مُقيِّم — بيانات السوق الفعلية (مولَّد آليًا من tools/build-real-data.js؛ لا يُعدَّل يدويًا)\n   المصدر: ${data.meta.dataset} على ${data.meta.host} — الرخصة ${data.meta.license}. أسعار عرض لا صفقات منفذة. */\n(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MuqayyimData = factory(); })(typeof self !== 'undefined' ? self : this, function () { return ${JSON.stringify(data)}; });\n`;
fs.writeFileSync(OUT, js);
console.log('rows', A.rows.length, 'bytes', js.length, 'cities', A.cities.length, 'districts', A.districts.length, 'compounds', A.compounds.length, 'types', A.types.join('|'));
