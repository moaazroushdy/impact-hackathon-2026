// اختبار شاشة «إدخال الأرقام واعتمادها» في متصفح حقيقي بلا واجهة. المتطلبات كما في ui-smoke.js: الخادم يعمل و Node 22 أو أحدث.
// التشغيل: node test/ui-sources.js   (BASE عنوان الخادم، DEBUG_PORT منفذ المتصفح)
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const BROWSER = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const BASE = process.env.BASE || 'http://localhost:4173/', PORT = +process.env.DEBUG_PORT || 9362;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const E = require('../web/engine.js').createEngine(), RS = E.real.stats;   // الأرقام المتوقعة تُقرأ من المحرك نفسه
const n0 = x => Math.round(x).toLocaleString('en-US'), refs = E.refRows();
const N = { all: refs.length, missing: refs.filter(r => r.status === 'missing' && !r.optional).length, review: refs.filter(r => r.status === 'review').length };
(async () => {
  if (!BROWSER) { console.error('لم أجد Edge أو Chrome.'); process.exit(2); }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'muq-src-'));
  const proc = spawn(BROWSER, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1500,1000', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 60 && !target; i++) { try { target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch (e) { await sleep(250); } }
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const pending = new Map(), errors = [], results = [];
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text); };
  const send = (method, params) => new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || 'eval error'); return r.result.result.value; };
  const ok = (name, cond, extra) => { results.push([!!cond, name, extra || '']); };
  const go = async hash => { await ev(`location.hash=${JSON.stringify(hash)}`); await sleep(300); };
  const txt = s => ev(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`);
  const count = s => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`);
  const click = async s => { const r = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)return false;e.click();return true;})()`); await sleep(250); return r; };
  const setVal = (s, v) => ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});if(!e)return false;e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
  const subm = async () => { await ev("document.querySelector('#ref-all,#ref-form').requestSubmit()"); await sleep(200); };
  const hash = () => ev('location.hash'), filter = v => click(`[data-seg="refstat"] [data-v="${v}"]`), pressed = () => ev("document.querySelector('[data-seg=\"refstat\"] [aria-pressed=\"true\"]').dataset.v");
  const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h || 900, deviceScaleFactor: 1, mobile: false });
  const PAGES = ['sources', 'sources/land', 'sources/materials', 'sources/ads', 'sources/refs', 'sources/published', 'sources/demo'];
  try {
    await send('Runtime.enable'); await send('Page.enable');
    await send('Page.navigate', { url: BASE }); await sleep(2000); await ev("localStorage.clear();localStorage.setItem('muqayyim.role','admin')"); await send('Page.reload'); await sleep(1800);

    /* لماذا الصفحة، والقوائم الثلاث */
    await go('sources');
    ok('الأهمية: جملة واحدة، ثم كل رقم وأين يظهر في التقييم', (await txt('#src-why h2')).includes('تقارنها اللجنة بالقيمة السوقية') && await ev("document.querySelector('#src-why').open") && await count('.feeds li') === 3 && /الخطوة 2: التقدير/.test(await txt('.feeds')) && /الخطوة 4: قرار اللجنة/.test(await txt('.feeds')) && await count('#src-why a[target]') === 1);
    ok('القوائم: ثلاث، ولكل قائمة من ينفذها، وتبدأ بالناقص', await count('.srcsteps button') === 3 && (await txt('.srcsteps')).includes('مسؤول النظام') && (await txt('.srcsteps')).includes('عضو اللجنة') && await pressed() === 'missing');
    ok('القوائم: الأعداد مطابقة للمحرك', +await txt('#ref-miss') === N.missing && +await txt('#ref-rev') === N.review && await txt('#ref-ok') === '0');
    const tasks = await ev("[...document.querySelectorAll('.tasks li')].map(x=>x.querySelector('.what').textContent)"), need = refs.filter(r => r.status === 'missing' && !r.optional);
    ok('الناقص: كل رقم ناقص له زر إضافة، ومكتوب ما يتوقف بدونه', await ev("[...document.querySelectorAll('.tasks [data-ref]')].map(x=>x.dataset.ref).sort().join()") === need.map(r => r.key).sort().join() && tasks.every(x => x.includes('لا تظهر القيمة المرجعية')));
    ok('الناقص: الأول يخص كل العقارات، وزر رئيسي واحد في القائمة، والفورم مغلقة', await ev("document.querySelector('.tasks [data-ref]').dataset.ref") === 'fees' && await count('#ref-list .tasks .btn.primary') === 1 && await ev("document.querySelector('#ref-all').hidden"));
    ok('الناقص: باقي المدن، والتحديث الشهري، والأسعار السابقة مطوية', await ev("['#ref-cities','#src-add','#ref-old'].every(x=>!document.querySelector(x).open)"));
    const seen = () => ev("[...document.querySelectorAll('.nrow')].filter(x=>x.offsetParent&&!x.closest('#ref-opt')).map(x=>x.dataset.row).join()");
    await click('.tasks [data-ref="fees"]'); ok('الإضافة: تُفتح لرقم واحد فقط، ويختفي الباقي', await seen() === 'fees' && await ev("document.activeElement.id") === 'v-fees' && await count('.tasks,#src-why,#src-add') === 0 && await ev("!document.querySelector('#r-gov').offsetParent&&!document.querySelector('#r-place').offsetParent"));
    await setVal('#v-fees', '3'); await click('#ref-all [data-form="all"]'); ok('الإضافة: أرقام أخرى من المصدر نفسه تفتح الفورم كاملة ويبقى المكتوب', (await seen()).split(',').length === 7 && await ev("document.querySelector('#v-fees').value") === '3'); await click('#ref-all [data-form-close]');
    await click('.tasks [data-ref="far:rsz"]'); ok('الإضافة: رقم المدينة يُفتح ومعه اختيار المكان، والملغى لا يبقى', await seen() === 'far' && (await txt('[data-row="far"] label')).includes('الشيخ زايد') && await ev("!!document.querySelector('#r-place').offsetParent&&document.querySelector('#v-fees').value===''")); await click('#ref-all [data-form-close]'); ok('الإضافة: الإلغاء يرجع إلى القائمة', await count('.tasks') > 0 && await ev("document.querySelector('#ref-all').hidden"));
    await filter('review'); ok('المراجعة: الأكثر أثرًا أولًا، والباقي بزر', await ev("document.querySelector('.t-rev [data-approve]').dataset.approve") === 'rate' && await ev("[...document.querySelectorAll('#ref-list .t-rev tbody tr')].filter(x=>x.offsetParent).length") === 5 && await click('#rev-all') && await ev("[...document.querySelectorAll('#ref-list .t-rev tbody tr')].filter(x=>x.offsetParent).length") === N.review && await ev("!document.querySelector('#src-why').open"));
    ok('الاطلاع: الروابط مع التحديث الشهري', await count('#src-info a') === 3 && (await txt('#src-info')).includes('لا تحتاج منك أي إدخال'));
    let nav = true; for (const p of ['sources/published', 'sources/demo']) { await go('sources'); await click(`#src-info a[href="#${p}"]`); if (await hash() !== '#' + p || await count('.srcnav [aria-current="page"]') !== 1 || await txt('.srcnav [aria-current]') !== await txt('#src-title') || await ev("document.activeElement.id") !== 'src-title') nav = false; }
    ok('التنقل: كل رابط يفتح صفحته، والتركيز على عنوانها', nav);
    await click('.srcnav .back'); ok('التنقل: الرجوع إلى القوائم', await hash() === '#sources' && await count('.srcsteps button') === 3);
    let addNav = true; for (const p of ['sources/materials', 'sources/ads', 'sources/land', 'sources/rents', 'sources/monthly']) { await go('sources'); await click(`#src-add a[href="#${p}"]`); if (await hash() !== '#' + p || await count('#paste,#mat-form,#ads-up') !== 1) addNav = false; } ok('التنقل: صفحات التحديث الشهري', addNav);
    await go('sources'); ok('التحديث: كل سعر له آخر تاريخ وحالة، مطابقة للمحرك', await count('#upd-table tbody tr') === 6 && await count('#upd-table .pill.warning') === E.updates().filter(x => x.due).length); await go('sources/monthly');
    const sendP = async (t, u) => { await ev(`(()=>{document.querySelector('#p-text').value=${JSON.stringify(t)};document.querySelector('#p-user').value=${JSON.stringify(u)};document.querySelector('#paste').requestSubmit()})()`); };
    await sendP('القاهرة الجديدة,التجمع الخامس,شقة,2026-12,42000,30,مصدر اختبار\nالقاهرة الجديدة,,شقة,2026-13,42000,30,مصدر اختبار', ''); ok('أسعار الشهور: الاسم مطلوب', (await txt('#p-err')).includes('اسمك'));
    await sendP('القاهرة الجديدة,التجمع الخامس,شقة,2026-12,42000,30,مصدر اختبار\nالقاهرة الجديدة,,شقة,2026-13,42000,30,مصدر اختبار', 'مدخل اختبار'); ok('أسعار الشهور: الصف السليم يُضاف والخطأ يُذكر سببه', await count('#monthly-list tbody tr') === 1 && (await txt('#p-err')).includes('السطر 2'), await txt('#p-err'));
    await click('#p-clear'); ok('أسعار الشهور: المسح يرجعها فارغة', await count('#no-monthly') === 1);
    await go('sources/rents'); ok('الإيجارات: كل وحدة بمساحتها وإيجارها ومصدر مدينتها', await count('#rents-table tbody tr:not(.ghead)') === E.rentList().length && await count('#rents-table .ghead a[target]') === 3 && await count('#avg-table tbody tr') === 18 && await count('#no-contracts') === 1);
    await sendP(Array.from({ length: 9 }, (_, i) => 'القاهرة الجديدة,التجمع الخامس,شقة,' + (120 + i * 5) + ',3,' + (15000 + i * 500) + ',2026-11-01').join('\n'), 'مدخل اختبار'); ok('الإيجارات: العقود الكافية تُستخدم', (await txt('#contracts')).includes('نعم') && (await txt('#p-ok')).includes('9 عقود'), await txt('#contracts tbody')); await click('#p-clear');
    await go('sources/xyz'); ok('التنقل: رابط غير معروف يعرض القوائم', await count('.srcsteps button') === 3);

    /* إعلانات البيع */
    await go('sources/ads');
    const order = () => ev("[...document.querySelectorAll('#city-table tbody tr')].map(r=>r.querySelector('b')?+r.querySelector('b').textContent.replace(/,/g,''):null)");
    const snap = E.real.snapshot('apt'), p = await order();
    ok('الإعلانات: كل المدن، مرتبة من الأعلى سعرًا', p.length === snap.length && p.filter(x => x).every((x, i, a) => !i || x <= a[i - 1]));
    ok('الإعلانات: أقل من 8 إعلانات بلا سعر وفي آخر الجدول', p.filter(x => x === null).length === snap.filter(c => c.n < 8).length && await click('[data-seg="citycls"] [data-v="chalet"]') && (await order()).pop() === null && (await txt('#city-table')).includes('بيانات غير كافية')); await click('[data-seg="citycls"] [data-v="apt"]');

    await click('[data-seg="citycls"] [data-v="villa"]'); const vs = E.real.snapshot('villa');
    ok('الإعلانات: فلتر الفيلات يغيّر الجدول والعدد', await ev("[...document.querySelectorAll('#city-table tbody tr')].reduce((s,r)=>s+ +r.cells[2].textContent,0)") === vs.reduce((a, c) => a + c.n, 0) && (await txt('#city-n')).startsWith(String(vs.reduce((a, c) => a + c.n, 0)))); await click('[data-seg="citycls"] [data-v="apt"]');
    ok('الإعلانات: اسم السعر وحسابه واضحان', (await txt('.srcpage')).includes('سعر متر الوحدة السكنية') && (await txt('.srcpage')).includes('سعر الوحدة كاش ÷ مساحة الوحدة'));
    ok('الإعلانات: المصدر والرخصة والتغطية ظاهرة بلا ضغط', await ev("['CC-BY-4.0','Hugging Face'].every(t=>document.querySelector('#ads-source').textContent.includes(t))") && await count('#ads-source a[target]') === 1 && (await txt('#view')).includes('الدلتا والصعيد') && (await txt('#view')).includes('أقل من 8 إعلانات'));
    ok('الإعلانات: الشرحان مطويان', await ev("!document.querySelector('#cash-eq').open&&!document.querySelector('#clean').open"));
    const led = await ev("[...document.querySelectorAll('#clean .step b')].map(b=>+b.textContent.replace('−','-').replace(/,/g,''))");
    ok('الإعلانات: خطوات الحذف مجموعها صحيح', led[0] === RS.raw && led.slice(0, -1).reduce((s, x) => s + x, 0) === RS.clean && led[led.length - 1] === RS.clean, led.join(' '));
    const ex = await ev("[...document.querySelectorAll('#cash-eq .steps b')].map(b=>+b.textContent.replace(/[^0-9]/g,''))");
    ok('الإعلانات: مثال التحويل مجموعه صحيح وأقل من المعلن', Math.abs(ex[1] + ex[2] - ex[3]) <= 1 && ex[3] < ex[0] && (await txt('#cash-eq')).includes('أقساطًا متساوية كل 3 أشهر'), ex.join(' '));
    await click('[data-open-ref="rate"]'); ok('الإعلانات: زر المعدل يفتح رقمه مباشرة', await hash() === '#sources/refs' && await count('#ref-form[data-key="rate"]') === 1 && await ev("document.activeElement.id") === 'r-value');

    /* أرقام مرجعية */
    await go('sources'); await go('sources/refs');
    ok('المرجعية: تبدأ بالناقص، والأعداد مطابقة', await pressed() === 'missing' && +await txt('#ref-miss') === N.missing && +await txt('#ref-rev') === N.review && await txt('#ref-ok') === '0');
    const opts = s => ev("[...document.querySelectorAll('" + s + " option')].map(o=>o.textContent)"), pick = async (s, v) => { await setVal(s, v); await sleep(150); }, val = s => ev("document.querySelector('" + s + "').value");
    ok('الفورم: المكان والمصدر والاسم مرة واحدة للفورم كلها', await count('#ref-all') === 1 && await count('#r-gov') === 1 && await count('#r-city') === 1 && await count('#r-source') === 1 && await count('#r-user') === 1 && await ev("!!document.querySelector('#ref-top #r-gov')&&!!document.querySelector('#ref-top #r-source')"));
    ok('الفورم: خانة لكل رقم، ومن أين يأتي، وحالته الآن', await ev("[...document.querySelectorAll('.nrow')].every(r=>(/^build:[123]$/.test(r.dataset.row)||/من أين/.test(r.querySelector('.nm .what').textContent))&&r.querySelector('.cur .pill')&&r.querySelector('input').labels.length===1)") && await count('.nrow') === 2 + 4 + refs.filter(r => r.status === 'missing' && !r.cityId && !r.key.startsWith('qty') && !r.key.startsWith('build')).length, String(await count('.nrow')));

    ok('المكان: محافظة ثم مدينة ثم مكان', (await opts('#r-gov')).length === 6 && (await opts('#r-place'))[0] === 'المدينة كلها' && (await opts('#r-city')).some(x => x.includes('ينقصها')));
    await click('.ways [data-form="all"]'); await setVal('#r-source', 'مستند اختبار'); await setVal('#r-user', 'مدخل اختبار'); await setVal('#v-fees', '2'); await setVal('#v-land', '999');
    await pick('#r-gov', 'الجيزة'); await pick('#r-city', 'rsz'); ok('المكان: تغييره يبقي المصدر والاسم وأرقام مصر، ويمسح رقم المكان فقط', await val('#r-source') === 'مستند اختبار' && await val('#r-user') === 'مدخل اختبار' && await val('#v-fees') === '2' && await val('#v-land') === '' && (await opts('#r-city')).length === 3); await setVal('#v-fees', '');
    await pick('#r-place', 'الحي 13 المجاورة 6'); ok('المكان: اختيار مكان يعرض رقمه الحالي', (await txt('[data-row="land"] .cur')).includes('23,620') && await ev("document.activeElement.id") === 'r-place');
    await setVal('#v-land', '236200'); ok('الفحص: ينبه وقت الكتابة لو الرقم بعيد، ويقرأه بمثال', /أكبر من ضعف/.test(await txt('#c-land')) && /118 مليون/.test(await txt('#c-land')), await txt('#c-land'));
    await subm(); ok('الفحص: التاريخ ونوع السعر مطلوبان', /تاريخ/.test(await txt('#ref-err')) && /نوع السعر/.test(await txt('#ref-err')));
    await setVal('#r-date', '2026-12-16'); await setVal('#v-basis', 'مزاد علني'); await subm(); ok('الفحص: لا يُحفظ الرقم البعيد إلا بتأكيد', await count('#r-sure') === 1 && await count('#ref-saved') === 0);
    await pick('#r-gov', 'الإسكندرية'); await pick('#r-place', '*'); await setVal('#v-land', '15000'); await subm(); ok('المكان: المكان الجديد يحتاج اسمًا', /اكتب اسم المكان/.test(await txt('#ref-err')) && await ev("document.querySelector('#r-other')!==null"));
    await click('[data-own-t="far"]'); await setVal('#v-far', '2.5'); await setVal('#o-source-far', 'اشتراطات بنائية'); await setVal('#o-date-far', '2026-11-01');
    await setVal('#r-other', 'مكان اختبار'); const rev0 = +await txt('#ref-rev'); await subm();
    ok('الفورم: رقمان بمصدرين يُحفظان مرة واحدة', +await txt('#ref-rev') === rev0 + 2 && await count('#ref-saved li') === 2 && await val('#r-user') === 'مدخل اختبار', await txt('#ref-saved'));
    const k0 = 'land:alx:مكان اختبار'; await click('[data-go-review]'); ok('المكان: المصدر المختلف محفوظ لرقمه فقط', (await ev("[...document.querySelectorAll('.t-rev tbody tr')].filter(r=>r.textContent.includes('مكان اختبار')).map(r=>r.querySelector('.src').textContent)")).sort().join('|').match(/اشتراطات بنائية.*\|.*مستند اختبار|مستند اختبار.*\|.*اشتراطات بنائية/));
    for (const k of [k0, 'far:alx:مكان اختبار']) { await filter('review'); await click('#ref-list [data-ref="' + k + '"]'); if (k === k0) ok('المكان: التعديل من المراجعة على الرقم نفسه', await count('#ref-form[data-key="' + k + '"]') === 1 && await count('#r-gov') === 0); await click('[data-ref-reset]'); }
    await filter('missing'); await click('#ref-clear'); await pick('#r-gov', 'القاهرة'); await setVal('#r-source', 'مستند قديم'); await setVal('#r-date', '2024-05-01'); await setVal('#r-user', 'مدخل اختبار'); await setVal('#v-build-2', '7000'); await subm();
    ok('السعر السابق: التاريخ الأقدم لا يغيّر السعر الحالي', (await txt('#ref-saved')).includes('فحُفظ كسعر سابق') && (await txt('[data-row="build:2"] .cur')).includes('11,500')); await filter('review'); ok('السعر السابق: له قائمة منفصلة عن المراجعة', (await txt('#ref-old')).includes('مايو 2024') && await count('.t-rev[class] tbody') >= 1 && +await txt('#ref-rev') === N.review); await click('#ref-old [data-ref="build:2@2024-05"]'); await click('[data-ref-reset]'); await filter('review');
    await filter('review'); ok('المرجعية: كل رقم موجود له قيمة ومصدر برابط وتاريخ', await count('#ref-list .t-rev tbody tr') === N.review && await ev("[...document.querySelectorAll('#ref-list .t-rev tbody tr')].every(r=>r.querySelector('.n b').textContent.trim()&&r.querySelector('.src a')&&/\\d{4}/.test(r.querySelector('.src .what').textContent))"));
    await filter('missing'); await click('#ref-clear'); await setVal('#v-fees', '2'); await subm(); ok('المرجعية: لا حفظ بلا مصدر وتاريخ', /بلا مصدر/.test(await txt('#ref-err')) && /تاريخ/.test(await txt('#ref-err')));
    await setVal('#r-source', 'مستند <b>اختبار</b>'); await setVal('#r-date', '2026-01-01'); await setVal('#r-user', 'مدخل اختبار'); await subm();
    ok('المرجعية: بعد الحفظ ينقص العدد، والرسالة تقول أين ذهب الرقم', +await txt('#ref-miss') === N.missing - 1 && +await txt('#ref-rev') === N.review + 1 && (await txt('#toast')).includes('ينتظر الاعتماد') && (await txt('#ref-saved')).includes('شخص آخر'), await txt('#toast'));
    await filter('review'); ok('المرجعية: نص المستخدم يظهر كنص، ومعه أنه من إدخاله', await count('.t-rev .src b') === 0 && (await txt('.t-rev')).includes('مستند <b>اختبار</b>') && (await txt('.t-rev')).includes('أدخله: مدخل اختبار'));
    ok('الاعتماد: القاعدة ظاهرة، والنموذج بلا حالة ولا اسم معتمد', await click('#ref-list [data-ref="fees"]') && await count('#r-status,#r-by') === 0 && await count('#ref-form input') === 5); await click('[data-ref-close]');
    const appr = async (by, n) => { await setVal('#r-pf0', n || '2'); await setVal('#r-by', by); await ev("document.querySelector('#ap-form').requestSubmit()"); await sleep(200); };
    await click('[data-approve="fees"]'); ok('الاعتماد: من يعتمد يكتب الرقم بنفسه، والمُدخل مخفي', await count('#ap-form input') === 2 && (await txt('.t-rev tr.sel')).includes('مخفي') && await ev("document.activeElement.id") === 'r-pf0' && await count('#ref-form') === 0 && await count('.t-rev tbody tr') === 2);
    await appr(''); ok('المرجعية: لا اعتماد بلا اسم', /اكتب اسم من يعتمد/.test(await txt('#ref-err')));
    await appr('مُدخل  إختبار'); ok('الاعتماد: من أدخل الرقم لا يعتمده', /من أدخل الرقم لا يعتمده/.test(await txt('#ref-err')));
    await appr('خبير اختبار', '3'); ok('الاعتماد: رقم مختلف عن المصدر لا يُعتمد', /لا يطابق/.test(await txt('#ref-err')) && await txt('#ref-ok') === '0');
    await appr('خبير اختبار'); await filter('approved'); ok('المرجعية: المعتمد في قائمته باسم من اعتمده ومن أدخله', await txt('#ref-ok') === '1' && (await txt('.t-ok')).includes('خبير اختبار') && (await txt('.t-ok')).includes('مدخل اختبار'));
    await send('Page.reload'); await sleep(1800); await filter('approved'); ok('الاعتماد: يبقى بعد إعادة فتح الصفحة', await txt('#ref-ok') === '1' && (await txt('.t-ok')).includes('خبير اختبار'));
    await click('[data-unapprove="fees"]'); ok('الاعتماد: يمكن إعادته للمراجعة', await txt('#ref-ok') === '0' && +await txt('#ref-rev') === N.review + 1); await filter('review');
    await click('#ref-list [data-ref="fees"]'); await click('[data-ref-reset]'); ok('المرجعية: مسح التعديل يرجع الرقم ناقصًا', +await txt('#ref-miss') === N.missing && await pressed() === 'missing' && await filter('approved') && (await txt('[data-list="approved"]')).includes('لم يُعتمد أي رقم بعد'));

    /* من التقدير إلى الرقم الناقص والعودة */
    const role = async x => { await ev(`(()=>{const e=document.querySelector('#role');e.value='${x}';e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(250); };
    await role('appraiser'); await go('valuation'); await click('#f-reset'); await ev("document.querySelector('#vform').requestSubmit()"); await sleep(300); await click('[data-need]'); await sleep(200); await click('#wrong-role [data-role]'); await sleep(200);
    ok('من التقدير: يفتح الرقم الناقص نفسه', await hash() === '#sources/refs' && await ev("document.activeElement.dataset.v") === 'far' && await pressed() === 'missing' && await count('#ref-need [data-ref]') >= 1);
    await click('#ref-all [data-form-close]'); ok('من التقدير: المطلوب له أولًا، وباقي الناقص مطوي', await count('#ref-need .btn.primary') === 1 && await count('#ref-list .btn.primary:not(#ref-save)') === 0 && await ev("!document.querySelector('#ref-others').open") && (await txt('#ref-others summary')).includes(String(N.missing - 2)));
    await filter('review'); ok('من التقدير: أرقامه أولًا في المراجعة', (await ev("[...document.querySelectorAll('#ref-list .t-rev tbody tr')].filter(x=>x.offsetParent).map(x=>x.querySelector('[data-approve]').dataset.approve)")).every(k => /^(profit|life|cond|build:2|land:rnc.*)$/.test(k)));
    await click('#ref-back'); ok('من التقدير: زر الرجوع يعود إليه', await hash() === '#valuation/2');

    /* مواد البناء */
    await go('sources/materials'); ok('المواد: كل مادة بسعري الشهرين والتغيّر ورابط المصدر', await count('#mat-table tbody tr') === E.MATS.items.length && await count('#mat-form .sub a[target]') === 2 && (await txt('#mat-table')).includes('41,340'));
    await setVal('#m-text', 'سجل سعر طن حديد التسليح 43000 جنيه، وسعر شيكارة الأسمنت البورتلاندي 225.5 جنيه خلال نوفمبر.'); await click('#m-read'); ok('المواد: القراءة من النص تملأ الخانات ولا تحفظ', await val('#mp-steel') === '43000' && await val('#mp-cement') === '225.5' && (await txt('#m-note')).includes('راجع كل رقم'), await val('#mp-steel') + ' ' + await val('#mp-cement'));
    await ev("document.querySelector('#mat-form').requestSubmit()"); ok('المواد: الشهر والمصدر والاسم مطلوبة', /شهر النشرة/.test(await txt('#m-err')) && /المصدر/.test(await txt('#m-err')));
    await setVal('#m-month', '2026-12'); await setVal('#m-source', 'نشرة اختبار'); await setVal('#m-user', 'مدخل اختبار'); await ev("document.querySelector('#mat-form').requestSubmit()"); await sleep(200); ok('المواد: الشهر الجديد يُحفظ والسابق يبقى للمقارنة', (await txt('#m-ok')).includes('ديسمبر 2026') && (await txt('#mat-table thead')).includes('أغسطس 2026') && (await txt('#mat-table')).includes('43,000'));
    ok('المواد: لا اقتراح تكلفة بلا كميات من مقايسة', await count('#mat-prop [data-prop]') === 0 && await count('#qty-form [data-mq]') === E.MATS.items.length);

    /* رفع إعلانات شهر جديد */
    await go('sources/ads'); await ev("(async()=>{const t='a,b';const dt=new DataTransfer();dt.items.add(new File([t],'x.csv',{type:'text/csv'}));const i=document.querySelector('#up-file');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()"); await sleep(1500); ok('رفع الإعلانات: ملف بأعمدة ناقصة يُرفض بالسبب', (await txt('#up-st')).includes('أعمدة ناقصة') && await count('#up-use') === 0, await txt('#up-st'));
    const csv = fs.readFileSync(path.join(__dirname, '../data-src/egypt_real_estate_listings_1000.csv'), 'utf8').split('\n').slice(0, 800).join('\n');
    await ev("(()=>{const dt=new DataTransfer();dt.items.add(new File([" + JSON.stringify(csv) + "],'x.csv'));const i=document.querySelector('#up-file');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}))})()"); await sleep(2500); ok('رفع الإعلانات: تدريب ومقارنة قبل الاستخدام', await count('#up-cmp tbody tr') === 3 && await count('#up-use') === 1, await txt('#up-cmp'));
    await setVal('#up-name', 'ملف اختبار'); await setVal('#up-url', 'https://example.org/x'); await click('#up-use'); await sleep(2200); ok('رفع الإعلانات: المنصة تعمل على الملف الجديد، والرجوع متاح', (await txt('#up-on')).includes('ملف اختبار'));
    await click('#up-off'); await sleep(2200); ok('رفع الإعلانات: الرجوع إلى الأصلية', await count('#up-on') === 0 && (await txt('#clean')).includes(n0(RS.clean)));

    /* أسعار منشورة، وسجلات تجريبية */
    await go('sources/published');
    ok('المنشورة: كل الأسعار بروابطها وتواريخها', await count('#anchors tbody tr:not(.ghead)') === E.DATA.anchors.length && await count('#anchors .src a[target]') === E.DATA.anchors.length && (await txt('.srchead')).includes('لا تغيّر أي قيمة'));
    ok('المنشورة: سعرنا يظهر للسكني فقط، ولا يُقارن فعلي بتجريبي', await ev("[...document.querySelectorAll('#anchors .ghead')].filter(x=>/تجاري|أراضٍ/.test(x.textContent)).every(x=>!x.textContent.includes('سعرنا'))") && (await txt('#anchors .ghead')).includes('سعرنا'));
    await go('sources/demo'); const dm = await ev("[...document.querySelectorAll('#demo-table tbody tr')].reduce((s,r)=>s+ +r.cells[3].textContent.replace(/,/g,''),0)");
    ok('التجريبية: ثلاثة أنواع، بلا أراضٍ، ومجموعها مطابق، وتحذير واضح', await count('#demo-table tbody tr') === 3 && !(await txt('#demo-table')).includes('أراضٍ') && (await txt('.srcpage .note')).includes('أسعار طرح رسمية') && dm === E.stats.clean && (await txt('.srchead')).includes('لا تستخدمها كأسعار') && await count('.srchead .ev.sim') === 1, String(dm));

    /* النصوص والمقاسات */
    let dash = [], wide = [];
    for (const w of [1440, 1000, 390]) { await size(w); for (const h of PAGES) { await go(h); if (h === 'sources/refs') { await filter('review'); await click('[data-approve]'); } await ev("document.querySelectorAll('.srcpage details').forEach(d=>{d.open=true})"); if (/\S\s*—\s*\S/.test(await ev("document.querySelector('.srcpage').innerText.replace(/\\n/g,' | ')").then(t => t.replace(/\| —/g, '')))) dash.push(h); if (await ev("(()=>{const m=document.querySelector('#main');return document.documentElement.scrollWidth>innerWidth+1||m.scrollWidth>m.clientWidth+1||[...document.querySelectorAll('.srcpage .panel')].some(p=>p.scrollWidth>p.clientWidth+1)})()")) wide.push(w + ' ' + h); } }
    ok('النصوص: بلا شرطة طويلة', dash.length === 0, Array.from(new Set(dash)).join(' '));
    ok('المقاسات: لا تمرير أفقيًا عند 1440 و1000 و390', wide.length === 0, wide.join(' '));
    ok('لا أخطاء JavaScript', errors.length === 0, errors.join(' | '));
  } catch (e) { ok('تنفيذ الاختبار', false, e.message); }
  for (const [pass, name, extra] of results) console.log((pass ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + String(extra).trim().slice(0, 160) + ']' : ''));
  const failed = results.filter(r => !r[0]).length;
  console.log(failed ? `\n${failed} FAILED of ${results.length}` : `\nALL ${results.length} PASSED`);
  await Promise.race([send('Browser.close'), sleep(1500)]); proc.kill(); await sleep(600);
  process.exit(failed ? 1 : 0);
})();
