// مقارنة طرق الحساب على إعلانات الكاش السكنية: هل يضيف نموذج الذكاء الاصطناعي دقة؟
// تحقق متقاطع بخمس طيّات يتكرر 10 مرات بتقسيم مختلف: كل إعلان يُقدَّر بنموذج لم يره.
// التشغيل: node tools/method-test.js   → يكتب web/method-test.js (أرقام مجمّعة فقط)
const fs = require('fs'), path = require('path');
const RL = require('../web/engine.js').createEngine().real, rows = RL.rows, REPS = 10;
const med = a => { a = a.slice().sort((x, y) => x - y); const n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const rand = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = { city: [], comps: [], model: [], both: [] }; let n = 0;
for (let rep = 0; rep < REPS; rep++) {
  const r0 = rand(500 + rep), f = rows.map(() => Math.floor(r0() * 5)), o = { city: [], comps: [], model: [], both: [] };
  for (let k = 0; k < 5; k++) {
    const tr = rows.filter((r, i) => f[i] !== k), m = RL.fit(tr), cm = {};
    rows.forEach((r, i) => {
      if (f[i] !== k || r.pay) return; const c = RL.core(m, r); if (!c.ok) return;
      const id = r.districtId, city = cm[id] = cm[id] || med(tr.filter(x => x.districtId === id).map(x => x.ppu));
      for (const [key, v] of [['city', city], ['comps', c.comp], ['model', c.hed], ['both', c.ppu]]) o[key].push(Math.abs(v / r.ppu - 1));
    });
  }
  n = o.both.length; for (const k in o) R[k].push(med(o[k]));
}
const out = { n, reps: REPS, folds: 5 }; for (const k in R) out[k] = { mdape: +(R[k].reduce((a, b) => a + b) / REPS).toFixed(3), min: +Math.min(...R[k]).toFixed(3), max: +Math.max(...R[k]).toFixed(3) };
fs.writeFileSync(path.join(__dirname, '..', 'web', 'method-test.js'), '/* ناتج tools/method-test.js — أرقام مجمّعة فقط. */\n(function (r, d) { if (typeof module === "object" && module.exports) module.exports = d; else r.MuqayyimMethods = d; })(typeof self !== "undefined" ? self : this, ' + JSON.stringify(out) + ');\n');
console.log(JSON.stringify(out, null, 1));
