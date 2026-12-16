/* يقرأ ملف إعلانات CSV ويحوّله إلى الشكل الذي يتعلم منه النموذج. يُستخدم في tools/build-real-data.js وفي شاشة «إعلانات البيع».
   يُسقط عمدًا ما لا يحتاجه التقييم: عنوان الإعلان، العنوان التفصيلي، اسم الوسيط، الرابط، وحقول الهاتف. */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.MuqayyimAds = f(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
function parseCSV(t) { const rows = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n') { r.push(c); rows.push(r); r = []; c = ''; } else if (ch !== '\r') c += ch; } if (c || r.length) { r.push(c); rows.push(r); } return rows; }
const COLS = ['id', 'portal', 'type', 'city', 'district', 'compound', 'price', 'area', 'bed', 'bath', 'finish', 'completion', 'developer', 'installment', 'downPct', 'years', 'lat', 'lng', 'scraped'];
const FIN = { '': 0, 'Core & Shell': 1, 'Semi-Finished': 2, 'Fully Finished': 3, 'Super Lux': 4 }, CMP = { '': 0, 'Ready': 1, 'Off-Plan': 2 };
const NEED = ['portalListingId', 'portal', 'propertyType', 'city', 'district', 'compoundName', 'priceEgp', 'areaSqm', 'bedrooms', 'bathrooms', 'finishingStatus', 'completionStatus', 'paymentMethod', 'downPaymentPercent', 'installmentYears', 'latitude', 'longitude', 'scrapedAt'];
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : null; }, r4 = v => v == null ? null : Math.round(v * 1e4) / 1e4;
const table = () => { const list = [], idx = new Map(); return { list, of: v => { if (!idx.has(v)) { idx.set(v, list.length); list.push(v); } return idx.get(v); } }; };
// { ok, missing } أو { ok, cols, portals, types, cities, districts, compounds, dates, rows }
function read(text) {
  const raw = parseCSV(String(text || '').replace(/^﻿/, '')), H = (raw[0] || []).map(h => h.trim()), missing = NEED.filter(k => !H.includes(k)); if (missing.length) return { ok: false, missing };
  const rows = raw.slice(1).filter(r => r.length === H.length).map(r => Object.fromEntries(H.map((h, i) => [h, r[i].trim()])));
  const portals = table(), types = table(), cities = table(), districts = table(), compounds = table(), dates = table();
  const out = rows.map(r => [
    r.portalListingId, portals.of(r.portal), types.of(r.propertyType), cities.of(r.city), districts.of(r.district), compounds.of(r.compoundName),
    num(r.priceEgp), num(r.areaSqm), num(r.bedrooms), num(r.bathrooms), FIN[r.finishingStatus] || 0, CMP[r.completionStatus] || 0,
    r.sellerType === 'Developer' ? 1 : 0, /nstallment/.test(r.paymentMethod) ? 1 : 0, num(r.downPaymentPercent), num(r.installmentYears),
    r4(num(r.latitude)), r4(num(r.longitude)), dates.of((r.scrapedAt || '').slice(0, 10))
  ]);
  return { ok: true, cols: COLS, portals: portals.list, types: types.list, cities: cities.list, districts: districts.list, compounds: compounds.list, dates: dates.list, rows: out };
}
return { read, NEED };
});
