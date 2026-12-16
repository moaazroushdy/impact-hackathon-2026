/* شاشة «الطلبات والقرارات»: قائمة الشغل بحالة كل طلب، وملف لكل قرار (متابعة، اعتراض، قرار نهائي)، وملف الأدلة للطباعة.
   #decisions القائمة · #decisions/D1 ملف القرار D1 · #decisions/D1/evidence ملف أدلته
   المواعيد من قانون الضريبة على العقارات المبنية بعد تعديله بالقانون 3 لسنة 2026: المادة 16 (60 يومًا للاعتراض) والمادة 17 (30 يومًا للقرار، ويكون نهائيًا). */
window.MuqayyimPages = window.MuqayyimPages || {};
window.MuqayyimPages.decisions = function (ctx) {
'use strict';
const { E, S, USER, ICON, $, esc, money, short, pct, fdate, ftime, pill, evTag, EV, go, saveLocal, toast, newValuation } = ctx;
const LAW = 'https://www.aldhshan.com/2026/11/3-2026-196-2008.html', DXB = 'https://dubailand.gov.ae/media/j5wh5jay/valution-standars-en_5_7_2020.pdf';
const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const day = s => { const d = s ? new Date(s) : new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const left = due => Math.round((Date.parse(due) - Date.parse(day())) / 864e5), days = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n < 11 ? n + ' أيام' : n + ' يومًا';
const dueText = due => { const n = left(due); return n > 0 ? `باقي ${days(n)}` : n === 0 ? 'آخر يوم اليوم' : `فات الميعاد منذ ${days(-n)}`; };
const full = x => Math.round(x).toLocaleString('en-US') + ' جنيه';   // الملف مستند رسمي: الرقم كاملًا بلا تقريب
const state = d => !d.objection ? null : d.objection.status;
const PILL = { open: () => pill('warning', 'اعتراض قيد المراجعة'), upheld: () => pill('ok', 'اعتراض: القيمة كما هي'), amended: () => pill('ok', 'اعتراض: القيمة تغيّرت') };
const kv = L => `<dl class="kv">${L.filter(Boolean).map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n + ' ' + (n < 11 ? few : many);

/* ---------- قائمة الشغل ---------- */
const clone = o => JSON.parse(JSON.stringify(o));
const TABS = [['todo', 'تنتظر إجراء', x => ['docs', 'committee', 'objection'].includes(x.status)], ['docs', 'ناقص مستندات', x => x.status === 'docs'], ['committee', 'تنتظر قرار اللجنة', x => x.status === 'committee'], ['objection', 'اعتراضات', x => x.status === 'objection'], ['done', 'صدر قرارها', x => x.status === 'decided' || x.status === 'final'], ['all', 'الكل', () => true]];
const ST_PILL = { docs: 'warning', committee: 'warning', objection: 'warning', decided: 'ok', final: 'ok' };
let tab = null;
const nextOf = x => x.status === 'docs' ? ['أكمل المستندات', 'open'] : x.status === 'committee' ? ['سجّل القرار', 'open'] : x.status === 'objection' ? ['راجع الاعتراض', 'file'] : ['افتح الملف', 'file'];
function openReq(q) {
  newValuation(); S.form = clone(q.form); S.req = { id: q.id, docs: Object.assign({}, q.docs), inspect: q.inspect ? clone(q.inspect) : null }; S.review = null;
  ctx.compute(false); go(S.result && S.result.ok ? 4 : 1);
}
function vList(root) {
  const all = E.workList(), ds = E.state.decisions, groups = {};
  ds.forEach(d => { const k = d.type + '|' + d.districtId, g = groups[k] = groups[k] || { type: d.type, districtId: d.districtId, n: 0, s: 0 }; g.n++; g.s += d.approved / d.estimate - 1; });
  if (tab && !all.some(TABS.find(t => t[0] === tab)[2])) tab = null;
  const cur = tab || (all.some(TABS[0][2]) ? 'todo' : 'all'), L = all.filter(TABS.find(t => t[0] === cur)[2]);   // ما لم يختر المستخدم تبويبًا يُفتح على ما ينتظر إجراء
  const row = x => { const n = nextOf(x); return `<tr data-req="${esc(x.id)}"><td data-l="الطلب"><span><b><bdi>${esc(x.id)}</bdi></b>${x.reqId && x.decisionId ? ` <span class="muted small">قرار <bdi>${esc(x.decisionId)}</bdi></span>` : ''}<br><span class="nb small muted">${fdate(x.at)}</span></span></td>
      <td data-l="العقار"><span>${esc(x.summary)} ${evTag(EV(x.type))}</span></td>
      <td data-l="القيمة" class="n"><span><b>${short(x.approved || x.estimate)}</b><br><span class="muted small">${x.approved ? `معتمدة${x.d.first ? `، كانت ${short(x.d.first.approved)}` : `، ${pct(x.approved / x.estimate - 1)} عن التقدير`}` : 'تقدير لم يُعتمد'}</span></span></td>
      <td data-l="المستندات" class="nb">${x.docs ? `${x.docs[0]} من ${x.docs[1]}` : '—'}</td>
      <td data-l="الحالة"><span>${pill(ST_PILL[x.status], x.statusAr)}${x.due ? `<br><span class="small">${dueText(x.due)}</span>` : ''}${x.watch ? `<br><span class="small">راجعه بعناية: ${esc(x.watch)}</span>` : ''}</span></td>
      <td data-l="الخطوة التالية" class="objc">${n[1] === 'open' ? `<button type="button" class="btn sm primary" data-open="${esc(x.reqId)}">${n[0]}</button>` : `<a class="btn sm${x.status === 'objection' ? ' primary' : ''}" href="#decisions/${esc(x.decisionId)}">${n[0]}</a>`}</td></tr>`; };
  root.innerHTML = (all.length ? `
  <div class="panel" id="queue"><div class="phead"><h2>قائمة الشغل</h2><span class="sub">الاعتراضات أولًا حسب الميعاد، ثم الطلبات الأضعف موثوقية.</span><div class="end"><button type="button" class="btn sm primary" data-new>قيّم عقارًا جديدًا</button></div></div>
    <div class="qtabs" role="group" aria-label="حالة الطلب">${TABS.map(t => { const n = all.filter(t[2]).length; return `<button type="button" data-tab="${t[0]}" aria-pressed="${t[0] === cur}"${n ? '' : ' disabled'}>${t[1]} <b>${n}</b></button>`; }).join('')}</div>
    <div class="scroll"><table class="tbl cards" id="dec-table"><thead><tr><th>الطلب</th><th>العقار</th><th class="n">القيمة</th><th>المستندات</th><th>الحالة</th><th>الخطوة التالية</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div></div>
  ${ds.length ? `<details class="panel fold" id="calib"><summary><h2>أثر القرارات على التقديرات التالية</h2></summary><p class="small muted" style="margin-bottom:10px">عندما تعتمد اللجنة قيمة، يقترب منها تقدير العقارات التالية من النوع نفسه في المنطقة نفسها. يزيد الأثر كلما زاد عدد القرارات. القرار المعترض عليه يتوقف أثره حتى تنتهي المراجعة.</p><div class="scroll"><table class="tbl"><thead><tr><th>النوع</th><th>المنطقة</th><th class="n">عدد القرارات</th><th class="n">متوسط فرق اللجنة عن التقدير</th><th class="n">التعديل المطبَّق الآن</th></tr></thead><tbody>${Object.values(groups).map(g => `<tr><td>${E.TYPES[g.type].ar}</td><td>${esc(E.D[g.districtId].ar)}</td><td class="n">${g.n}</td><td class="n">${pct(g.s / g.n)}</td><td class="n">${pct(E.calib(g.type, g.districtId).factor - 1)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}` : `
  <div class="empty" id="dec-empty"><h2>لا توجد طلبات بعد</h2><p>كل عقار تقيّمه وتحفظه يظهر هنا، ومعه ما ينقصه والخطوة التالية.</p><div class="actions" style="margin-top:14px"><button type="button" class="btn primary" data-new>ابدأ تقييم عقار</button></div></div>`) + `
  <details class="panel fold" id="audit"><summary><h2>سجل كل ما حدث في النظام (${E.state.audit.length})</h2></summary><div class="scroll"><table class="tbl"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>التفاصيل</th></tr></thead><tbody>${E.state.audit.map(a => `<tr><td class="nb">${ftime(a.at)}</td><td>${esc(a.by)}</td><td>${esc(a.action)}</td><td class="muted">${esc(a.detail)}</td></tr>`).join('')}</tbody></table></div></details>`;
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-new')) { if (S.result || S.review) newValuation(); go(1); }
    else if (b.dataset.tab) { tab = b.dataset.tab; ctx.render(); $(`[data-tab="${tab}"]`).focus(); }
    else if (b.dataset.open) { const q = E.state.requests.find(x => x.id === b.dataset.open); if (q && q.form) openReq(q); }
  });
}

/* ---------- متابعة الطلب: ماذا حدث، ومتى، ومن ---------- */
function eventsOf(d) {
  const q = E.state.requests.find(x => x.decisionId === d.id), f = d.first || d, o = d.objection, L = (q ? q.log.filter(x => !/قرار اللجنة/.test(x.t)) : []).map(x => [x.at, x.t, x.by]);
  L.push([f.at, `صدر قرار اللجنة: ${full(f.approved)}`, f.by]);
  if (o) { L.push([o.at, `سُجّل اعتراض: ${o.reasonAr}`, o.by]); if (o.result) L.push([o.result.at, `القرار النهائي: ${o.status === 'amended' ? 'القيمة ' + full(o.result.value) : 'القيمة كما هي'}`, o.result.by]); }
  return L.sort((x, y) => x[0] < y[0] ? -1 : 1);
}
const trackHTML = d => `<details class="panel fold" id="track"><summary><h2>متابعة الطلب</h2></summary><ol class="track">${eventsOf(d).map(x => `<li><b>${esc(x[1])}</b><small>${ftime(x[0])} · ${esc(x[2])}</small></li>`).join('')}${state(d) === 'open' ? `<li class="wait"><b>ينتظر القرار النهائي</b><small>الميعاد ${fdate(d.objection.due)}: ${dueText(d.objection.due)}</small></li>` : ''}</ol></details>`;

/* ---------- ملف الأدلة: كل ما بُنيت عليه القيمة في مستند واحد للطباعة ---------- */
function vEvidence(root, d) {
  const q = E.state.requests.find(x => x.decisionId === d.id), f = d.first || d, o = d.objection, v = d.form ? E.valuate(ctx.inputOf(d.form), { noCalib: true }) : null, ok = v && v.ok, real = EV(d.type) === 'real', money0 = x => full(x);
  const Q = real ? E.qualityAsk() : null, all = Q && Q.all, T = E.docsFor(d.type), I = q && q.inspect, F = Object.assign({}, d.form, d.form && d.form.doc), loc = [F.gov, F.street, F.floor && 'الدور ' + F.floor, F.year && 'سنة البناء ' + F.year, F.cond && E.COND[F.cond] && 'الحالة: ' + E.COND[F.cond]].filter(Boolean);
  const sec = (n, t, body) => `<section class="evsec"><h3 class="h3">${n}. ${t}</h3>${body}</section>`;
  let n = 0; const S1 = [];
  S1.push(sec(++n, 'العقار', kv([['الوصف', esc(d.summary)], loc.length && ['بيانات إضافية', loc.map(esc).join('، ')], ['مصدر الأسعار', real ? 'إعلانات بيع فعلية (أسعار عرض)' : 'سجلات تجريبية، ليست أسعار سوق']])));
  S1.push(sec(++n, 'كيف وصل النظام إلى الرقم', ok ? kv(v.market.methods.map(m => [esc(m.ar), `${money0(m.value)} <span class="muted">(${esc(m.note)})</span>`]).concat([['التقدير الآن', `<b>${money0(v.market.value)}</b>، والنطاق المرجّح ${short(v.market.low)} – ${short(v.market.high)}`], ['التقدير وقت القرار', money0(d.estimate)], ['الموثوقية', `${v.confidence.gradeAr} (${v.confidence.score} من 100)`], v.rent.ok && ['إيجار الوحدة في الشهر', money0(v.rent.monthly)]])) + (Math.abs(v.market.value / d.estimate - 1) > .005 ? '<p class="small muted">يختلف الرقمان إذا تغيّرت الأرقام المرجعية، أو كان لقرارات اللجنة السابقة في المنطقة أثر وقت القرار.</p>' : '') : `<p>${money0(d.estimate)} وقت القرار. ${d.form ? 'النظام الآن لا يُصدر تقديرًا لهذا العقار: ' + esc(v.reasons[0]) : 'سُجّل القرار دون بيانات العقار الكاملة، فلا يمكن عرض خطوات الحساب.'}</p>`));
  if (ok) S1.push(sec(++n, `العقارات المشابهة (${v.comparables.length})`, `<div class="scroll"><table class="tbl cards" id="ev-comps"><thead><tr><th>الإعلان</th><th>المكان</th><th class="n">المساحة</th><th class="n">سعر المتر</th><th class="n">بعد تعديل الفروق</th></tr></thead><tbody>${v.comparables.map(c => `<tr><td data-l="الإعلان"><span><bdi>${esc(c.source)}</bdi>${c.ref ? ` <bdi>#${esc(c.ref)}</bdi>` : ''}</span></td><td data-l="المكان">${esc(c.sector && c.sector !== '—' ? c.sector : c.district)}</td><td data-l="المساحة" class="n">${ctx.n0(c.units)}</td><td data-l="سعر المتر" class="n">${ctx.n0(c.ppu)}</td><td data-l="بعد تعديل الفروق" class="n"><b>${ctx.n0(c.adjPpu)}</b></td></tr>`).join('')}</tbody></table></div>`));
  if (ok && v.check) S1.push(sec(++n, 'مقارنة بسعر منشور', `<p>سعر المتر عندنا <b>${ctx.n0(v.market.ppu)}</b> جنيه. المنشور لـ${E.UNIT_CLS[v.check.cls][0]} ${esc(v.check.place || v.district.ar)}: ${ctx.n0(v.check.med)}، والمعتاد من ${ctx.n0(v.check.lo)} إلى ${ctx.n0(v.check.hi)}. المصدر: ${ctx.ptSrc(v.check)}.</p>`));
  if (all && all.ok) S1.push(sec(++n, 'دقة النظام', `<p>جرّبنا النظام على ${all.n} إعلانًا لم يرها. التشتت حول القيمة (<bdi>COD</bdi>) ${all.cod.toFixed(1)}، والحد المقبول في معيار <bdi>IAAO</bdi> للسكني حتى ${E.IAAO.cod.residential}. ${all.cod > E.IAAO.cod.residential ? 'لم نصل إلى الحد بعد، لذلك القرار للجنة.' : 'داخل الحد.'}</p>`));
  S1.push(sec(++n, 'المستندات والمعاينة', q ? `<ul class="evdocs">${T.map(x => `<li class="${q.docs[x.key] ? '' : 'no'}">${esc(x.ar)}: ${q.docs[x.key] ? 'مستلم' : 'ناقص'}</li>`).join('')}</ul>${I ? `<p class="small">المعاينة: ${E.INSPECT.items.filter(x => I.r[x[0]]).map(x => `${x[1]} ${I.r[x[0]]} من 4`).join('، ') || 'بلا درجات'}${I.by ? ' · ' + esc(I.by) : ''}${I.date ? '، ' + fdate(I.date) : ''}</p>` : '<p class="small muted">لم تُسجَّل معاينة.</p>'}` : '<p class="muted">لم تُسجَّل مستندات مع هذا القرار.</p>'));
  S1.push(sec(++n, 'قرار اللجنة', kv([['القيمة المعتمدة أولًا', `<b>${money0(f.approved)}</b> (${pct(f.approved / d.estimate - 1)} عن التقدير)`], ['السبب', esc(f.reason) + (f.notes ? ' · ' + esc(f.notes) : '')], ['التاريخ ومن سجّله', `${fdate(f.at)}، ${esc(f.by)}`]])));
  if (o) S1.push(sec(++n, 'الاعتراض', kv(objRows(o).concat([o.re && ['التقدير بعد تصحيح البيانات', `${money0(o.re.estimate)}${o.re.changes.length ? ` (تغيّر: ${o.re.changes.map(esc).join('، ')})` : ''}`], o.result && ['القرار النهائي', `<b>${money0(o.result.value)}</b> · ${esc(o.result.reason)} · ${esc(o.result.by)}، ${fdate(o.result.at)}`]]))));
  S1.push(sec(++n, 'ما حدث بالترتيب', `<ol class="track">${eventsOf(d).map(x => `<li><b>${esc(x[1])}</b><small>${ftime(x[0])} · ${esc(x[2])}</small></li>`).join('')}</ol>`));
  root.innerHTML = `<div class="stack"><article class="panel report" id="evidence"><header><div><h2>ملف أدلة القرار <bdi>${esc(d.id)}</bdi></h2><p class="small muted">أُعدّ يوم ${fdate(new Date().toISOString())} لعرضه على لجنة الطعن</p></div>${evTag(EV(d.type))}</header>
    <div class="approved"><span>القيمة الحالية</span><b>${full(d.approved)}</b><small>${o ? (o.status === 'open' ? 'عليها اعتراض قيد المراجعة' : o.status === 'amended' ? 'عُدّلت بعد اعتراض' : 'بقيت كما هي بعد اعتراض') : 'لا يوجد اعتراض'}</small></div>
    ${S1.join('')}<div class="signs"><span>مقرر اللجنة</span><span>عضو اللجنة</span><span>رئيس اللجنة</span></div>
    <p class="note">التقدير الآلي استرشادي، والقرار للجنة. لا يحتوي الملف على اسم صاحب العقار.</p></article>
    <div class="stepnav"><button type="button" class="btn primary" id="ev-print">اطبع الملف أو احفظه PDF</button><a class="btn" href="#decisions/${esc(d.id)}">رجوع للقرار</a></div></div>`;
  root.addEventListener('click', ev => { if (ev.target.id === 'ev-print') window.print(); });
}
const evBar = d => `<div class="panel evbar" id="ev-bar"><div><h2>ملف الأدلة</h2><p class="small muted">كل ما بُنيت عليه القيمة في مستند واحد: العقار، والحساب، والعقارات المشابهة، والمستندات، والقرارات.</p></div><a class="btn" href="#decisions/${esc(d.id)}/evidence">افتح ملف الأدلة</a></div>`;

/* ---------- ملف الاعتراض ---------- */
const STEPS = [['تسجيل الاعتراض', 'الموظف يكتب السبب والتاريخ'], ['مراجعة الأسباب', 'يُعاد الحساب لو تغيّرت البيانات'], ['القرار النهائي', 'اللجنة تُبقي القيمة أو تعدّلها']];
const stepsBar = cur => `<ol class="osteps" aria-label="خطوات الاعتراض">${STEPS.map((s, i) => `<li class="${i + 1 < cur ? 'done' : i + 1 === cur ? 'on' : ''}"${i + 1 === cur ? ' aria-current="step"' : ''}><span class="num">${i + 1 < cur ? '✓' : i + 1}</span><span><b>${s[0]}</b><small>${s[1]}</small></span></li>`).join('')}</ol>`;
const fld = (id, label, attrs, wide) => `<div class="field${wide ? ' wide' : ''}"><label for="${id}">${label}</label><input id="${id}" ${attrs}></div>`;
const head = d => { const f = d.first || d; return `<div class="panel" id="obj-dec"><div class="phead"><h2>القرار <bdi>${esc(d.id)}</bdi></h2><span class="sub">${esc(d.summary)} ${evTag(EV(d.type))}</span></div>${kv([['القيمة المعتمدة', `<b>${full(f.approved)}</b>`], ['تقدير النظام وقتها', `${full(d.estimate)} (الفرق ${pct(f.approved / d.estimate - 1)})`], ['سبب القرار', esc(f.reason) + (f.notes ? ' · ' + esc(f.notes) : '')], ['تاريخه ومن سجّله', `${fdate(f.at)}، ${esc(f.by)}`]])}</div>`; };
const objRows = o => [['سبب الاعتراض', esc(o.reasonAr)], ['التفاصيل', esc(o.details)], o.docs && ['المستندات', esc(o.docs)], o.claimed && ['القيمة التي يطلبها', full(o.claimed)], ['إخطار صاحب العقار بالقيمة', fdate(o.notifiedAt)], ['تقديم الاعتراض', `${fdate(o.receivedAt)} ${o.late ? pill('warning', 'بعد ميعاد 60 يومًا') : pill('ok', 'في الميعاد')}`], ['سجّله', esc(o.by)]];

function addHTML(d) {
  return `<form class="panel" id="obj-form" novalidate><div class="phead"><h2>سجّل الاعتراض</h2><span class="sub">يكتبه الموظف نقلًا عن طلب صاحب العقار. لا تكتب اسمه ولا رقم هاتفه.</span></div>
    <div class="form"><div class="field"><label for="o-reason">سبب الاعتراض</label><select id="o-reason"><option value="">اختر السبب</option>${Object.keys(E.OBJ_REASONS).map(k => `<option value="${k}">${E.OBJ_REASONS[k]}</option>`).join('')}</select></div>
      ${fld('o-claimed', 'القيمة التي يطلبها بالجنيه (اختياري)', 'type="number" min="1" step="1000" inputmode="numeric"')}
      <div class="field wide"><label for="o-details">تفاصيل الاعتراض</label><textarea id="o-details" rows="3" maxlength="600" placeholder="مثال: المساحة في عقد الملكية 140 م²، والمسجّل 150 م²."></textarea></div>
      ${fld('o-docs', 'المستندات المقدَّمة (اختياري)', 'type="text" maxlength="200" placeholder="مثال: عقد الملكية، صور المعاينة"', true)}
      ${fld('o-notified', 'تاريخ إخطار صاحب العقار بالقيمة', `type="date" max="${day()}" min="${day(d.first ? d.first.at : d.at)}"`)}
      ${fld('o-received', 'تاريخ تقديم الاعتراض', `type="date" max="${day()}" value="${day()}"`)}
      ${fld('o-by', 'اسم الموظف', 'type="text" maxlength="60" autocomplete="off"')}</div>
    <p class="note">للاعتراض 60 يومًا من الإخطار، ثم 30 يومًا لقرار اللجنة: ${link(LAW, 'قانون الضريبة على العقارات المبنية، المادتان 16 و17 بعد تعديل 2026')}. الجهات الأخرى تطبّق مواعيدها.</p>
    <div class="errors" id="o-err" role="alert" hidden></div>
    <div class="actions" style="margin-top:14px"><button type="submit" class="btn primary">سجّل الاعتراض</button><a class="btn" href="#decisions">رجوع للقرارات</a></div></form>`;
}
function reHTML(d) {
  const o = d.objection, r = o.re;
  return `<div class="panel" id="obj-re"><div class="phead"><h2>أعد الحساب لو تغيّرت بيانات العقار</h2><span class="sub">مثل المساحة أو التشطيب أو سنة البناء. لو البيانات صحيحة كما هي، انتقل إلى القرار.</span></div>
    ${r ? `<div class="mix" id="re-cmp"><div><span>التقدير الأول</span><b>${full(d.estimate)}</b><small>${esc(d.summary)}</small></div><div><span>التقدير بعد التصحيح</span><b>${full(r.estimate)}</b><small>${esc(r.summary)}</small></div><div><span>الفرق</span><b>${pct(r.estimate / d.estimate - 1)}</b><small>${r.changes.length ? 'تغيّر: ' + r.changes.map(esc).join('، ') : 'البيانات نفسها. الفرق من تحديث الأسعار أو توقف أثر هذا القرار على منطقته.'}</small></div></div>` : ''}
    ${d.form ? `<div class="actions"><button type="button" class="btn" id="o-re">${r ? 'أعد الحساب مرة أخرى' : 'صحّح البيانات وأعد الحساب'}</button></div>` : '<p class="note">هذا القرار سُجّل دون بيانات العقار الكاملة، فلا يمكن إعادة حسابه من هنا.</p>'}</div>`;
}
function decideHTML(d) {
  const o = d.objection, amend = mode === 'amend', sug = o.re ? o.re.estimate : d.approved;
  return `<form class="panel" id="obj-decide" novalidate><div class="phead"><h2>ما القرار النهائي؟</h2><span class="sub">ميعاد القرار ${fdate(o.due)}: ${dueText(o.due)}.</span></div>
    ${o.late ? `<div class="callout" style="margin-bottom:12px">${ICON.warn}<div><b>الاعتراض قُدّم بعد 60 يومًا من الإخطار.</b> اللجنة تقرر هل تقبله، وتكتب ذلك في السبب.</div></div>` : ''}
    <div class="choice" role="radiogroup" aria-label="القرار النهائي"><label class="${amend ? '' : 'on'}"><input type="radio" name="omode" value="uphold"${amend ? '' : ' checked'}><span><b>القيمة كما هي</b><small>${full(d.approved)}</small></span></label>
      <label class="${amend ? 'on' : ''}"><input type="radio" name="omode" value="amend"${amend ? ' checked' : ''}><span><b>تعديل القيمة</b><small>بقيمة جديدة وسبب مكتوب</small></span></label></div>
    <div class="form" style="margin-top:14px">${amend ? fld('o-value', `القيمة الجديدة بالجنيه${o.re ? ' (مكتوب التقدير بعد التصحيح)' : ''}`, `type="number" min="1" step="1000" inputmode="numeric" value="${Math.round(sug)}"`, true) : ''}
      <div class="field wide"><label for="o-why">سبب القرار</label><textarea id="o-why" rows="3" maxlength="600"></textarea></div>
      ${fld('o-judge', 'اسم رئيس لجنة المراجعة', 'type="text" maxlength="60" autocomplete="off"')}</div>
    <p class="note">يراجعه شخص غير من سجّل القيمة الأولى وغير من سجّل الاعتراض: ${link('https://manshurat.org/node/63714', 'المادة 17')} تمنع الجمع بين لجنة التقدير ولجنة الطعن. القرار نهائي ولا يُعدَّل بعد تسجيله.</p>
    <div class="errors" id="o-err2" role="alert" hidden></div>
    <div class="actions" style="margin-top:14px"><button type="submit" class="btn primary">سجّل القرار النهائي</button><a class="btn" href="#decisions">رجوع للقرارات</a></div></form>`;
}
function doneHTML(d) {
  const o = d.objection, r = o.result, f = d.first || d;
  return `<article class="panel report" id="obj-report"><header><div><h2>نتيجة إعادة النظر في التقييم</h2><p class="small muted">القرار <bdi>${esc(d.id)}</bdi> · ${fdate(r.at)} · ${esc(r.by)}</p></div>${evTag(EV(d.type))}</header>
    <div class="approved"><span>القيمة النهائية</span><b>${full(d.approved)}</b><small>${o.status === 'amended' ? `عُدّلت من ${full(f.approved)} (${pct(d.approved / f.approved - 1)})` : 'بقيت القيمة كما هي'}</small></div>
    <section><h3 class="h3">سبب القرار</h3><p>${esc(r.reason)}</p></section>
    <div class="grid2 even"><section><h3 class="h3">الاعتراض</h3>${kv(objRows(o))}</section><section><h3 class="h3">القرار الأول</h3>${kv([['العقار', esc(d.summary)], ['القيمة', full(f.approved)], ['تقدير النظام وقتها', full(d.estimate)], o.re && ['التقدير بعد تصحيح البيانات', `${full(o.re.estimate)}${o.re.changes.length ? ` (تغيّر: ${o.re.changes.map(esc).join('، ')})` : ''}`], ['السبب', esc(f.reason)], ['تاريخه ومن سجّله', `${fdate(f.at)}، ${esc(f.by)}`]])}</section></div>
    <div class="signs"><span>مقرر اللجنة</span><span>عضو اللجنة</span><span>رئيس اللجنة</span></div>
    <p class="note">التقدير الآلي استرشادي، والقرار للجنة. قرار لجنة الطعن نهائي، والطعن عليه يكون أمام المحكمة المختصة (المادة 17).</p></article>
    <div class="stepnav"><button type="button" class="btn primary" id="o-print">اطبع النتيجة أو احفظها PDF</button><a class="btn" href="#decisions">رجوع للقرارات</a></div>`;
}
let mode = 'uphold', last = null;
function vFile(root, d) {
  if (last !== d.id) { mode = 'uphold'; last = d.id; }
  const o = d.objection, st = state(d);
  if (st === 'open' && o.re && o.fresh) { mode = 'amend'; delete o.fresh; }
  root.innerHTML = `<div class="stack">${stepsBar(!st ? 1 : st === 'open' ? (o.re ? 3 : 2) : 4)}${st && st !== 'open' ? doneHTML(d) : `${head(d)}${!st ? addHTML(d) : `<div class="panel" id="obj-info"><div class="phead"><h2>الاعتراض</h2><span class="sub">${PILL.open()}</span></div>${kv(objRows(o))}</div>${reHTML(d)}${decideHTML(d)}`}`}${evBar(d)}${trackHTML(d)}</div>`;
  const fail = (id, r) => { const e = $(id, root); e.textContent = r.error; e.hidden = false; const f = r.field && $('#o-' + r.field, root); if (f) f.focus(); };
  const val = id => ($(id, root) || {}).value;
  root.addEventListener('submit', ev => {
    ev.preventDefault();
    if (ev.target.id === 'obj-form') {
      const r = E.addObjection(d.id, { reason: val('#o-reason'), details: val('#o-details'), docs: val('#o-docs'), claimed: val('#o-claimed'), notifiedAt: val('#o-notified'), receivedAt: val('#o-received'), by: val('#o-by') });
      if (!r.ok) return fail('#o-err', r);
      saveLocal(); toast('سُجّل الاعتراض. راجعه الآن أو ارجع إليه من القرارات.');
    } else {
      const r = E.resolveObjection(d.id, { outcome: mode === 'amend' ? 'amended' : 'upheld', value: mode === 'amend' ? val('#o-value') : d.approved, reason: val('#o-why'), by: val('#o-judge') });
      if (!r.ok) return fail('#o-err2', r);
      S.review = null; saveLocal(); toast('سُجّل القرار النهائي.');
    }
    ctx.render(); $('#main').scrollTop = 0;
  });
  root.addEventListener('change', ev => { if (ev.target.name !== 'omode') return; const why = val('#o-why'), by = val('#o-judge'); mode = ev.target.value; ctx.render(); $('#o-why').value = why; $('#o-judge').value = by; $(`[name="omode"][value="${mode}"]`).focus(); });
  root.addEventListener('click', ev => {
    if (ev.target.id === 'o-print') window.print();
    if (ev.target.id === 'o-re') { newValuation(); S.form = JSON.parse(JSON.stringify(o.re && o.re.form || d.form)); S.review = d.id; go(1); }
  });
}
return function vDecisions(root, arg, sub) {
  const d = arg && E.state.decisions.find(x => x.id === arg);
  if (arg && !d) history.replaceState(null, '', '#decisions');
  return d ? sub === 'evidence' ? vEvidence(root, d) : vFile(root, d) : vList(root);
};
};
