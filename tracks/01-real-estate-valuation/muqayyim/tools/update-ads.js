/* التحديث الشهري لإعلانات البيع: يحمّل أحدث نسخة من المصدر المرخّص، ولو تغيّرت يحفظ القديمة ويعيد بناء البيانات ثم يشغّل الاختبار.
   التشغيل: npm run update      (يمكن جدولته كل شهر على الخادم) */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..');
const ID = 'elsiddik/egypt-real-estate-prices-compounds-2026', FILE = 'data/egypt_real_estate_listings_1000.csv', SRC = path.join(ROOT, 'data-src', 'egypt_real_estate_listings_1000.csv'), run = (f, env) => execFileSync(process.execPath, [path.join(ROOT, f)], { stdio: 'inherit', env: Object.assign({}, process.env, env) });
(async () => {
  const info = await (await fetch('https://huggingface.co/api/datasets/' + ID)).json(), r = await fetch(`https://huggingface.co/datasets/${ID}/resolve/main/${FILE}`); if (!r.ok) throw new Error('تعذّر تحميل الملف: ' + r.status);
  const text = await r.text(), old = fs.readFileSync(SRC, 'utf8'), A = require('../web/ads-import.js').read(text), date = String(info.lastModified || '').slice(0, 10), today = new Date().toISOString().slice(0, 10);
  if (!A.ok) throw new Error('أعمدة الملف تغيّرت: ' + A.missing.join('، '));
  if (JSON.stringify(A) === JSON.stringify(require('../web/ads-import.js').read(old))) { console.log(`لا توجد نسخة أحدث. آخر تحديث عند المصدر: ${date}`); return; }
  const last = require('../web/ads-import.js').read(old).dates.slice().sort().pop(), dir = path.join(ROOT, 'data-src', 'history'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, last + '.csv'), old);
  const DATA = path.join(ROOT, 'web', 'data-real.js'), before = fs.readFileSync(DATA);
  // لو فشل الاختبار ترجع النسخة القديمة، فلا تعمل المنصة ببيانات لم تنجح
  try { fs.writeFileSync(SRC, text); run('tools/build-real-data.js', { ADS_MODIFIED: date, ADS_RETRIEVED: today }); run('test/engine.test.js'); } catch (e) { fs.writeFileSync(SRC, old); fs.writeFileSync(DATA, before); throw new Error('لم ينجح الاختبار على الملف الجديد، فرجعت النسخة السابقة.'); }
  run('tools/build-single.js');
  console.log(`تم: ${A.rows.length} إعلان، والنسخة السابقة محفوظة في data-src/history/${last}.csv. أعد تشغيل الخادم.`);
})().catch(e => { console.error(e.message); process.exit(1); });
