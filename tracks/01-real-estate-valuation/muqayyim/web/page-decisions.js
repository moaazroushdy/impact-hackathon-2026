/* شاشة «متابعة الطلبات»: كل عقار حُفظ وحالته، وملف لكل قرار (متابعة، اعتراض، قرار نهائي)، وملف الأدلة للطباعة.
   #decisions القائمة · #decisions/D1 ملف القرار D1 · #decisions/D1/evidence ملف أدلته · #decisions/D1/report تقريره · #decisions/T1 طلب لم يصدر فيه قرار
   ما يظهر حسب الصفة: المقيّم يكمل ويرسل ويصحّح، واللجنة تقرر، ومسؤول النظام يطّلع على الكل وعلى السجل
   المواعيد من قانون الضريبة على العقارات المبنية بعد تعديله بالقانون 3 لسنة 2026: المادة 16 (60 يومًا للاعتراض) والمادة 17 (30 يومًا للقرار، ويكون نهائيًا). */
window.MuqayyimPages = window.MuqayyimPages || {};
window.MuqayyimPages.decisions = function (ctx) {
'use strict';
const { E, S, USER, ICON, $, esc, money, short, pct, fdate, ftime, pill, evTag, EV, go, saveLocal, toast, newValuation, vsEst, WAIT, reqHref } = ctx;
const role = k => S.role === k;
const LAW = 'https://www.aldhshan.com/2026/11/3-2026-196-2008.html', DXB = 'https://dubailand.gov.ae/media/j5wh5jay/valution-standars-en_5_7_2020.pdf';
const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const day = s => { const d = s ? new Date(s) : new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const left = due => Math.round((Date.parse(due) - Date.parse(day())) / 864e5), days = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n < 11 ? n + ' أيام' : n + ' يومًا';
const dueText = due => { const n = left(due); return n > 0 ? `باقي ${days(n)}` : n === 0 ? 'آخر يوم اليوم' : `فات الميعاد منذ ${days(-n)}`; };
const full = x => Math.round(x).toLocaleString('en-US') + ' جنيه';   // الملف مستند رسمي: الرقم كاملًا بلا تقريب
const state = d => !d.objection ? null : d.objection.status;
const kv = L => `<dl class="kv">${L.filter(Boolean).map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl>`;
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n + ' ' + (n < 11 ? few : many);

/* ---------- قائمة الشغل ---------- */
const clone = o => JSON.parse(JSON.stringify(o));
const DONE = x => x.status === 'decided' || x.status === 'final';
const TABS = () => [['todo', role('committee') ? 'تنتظر قرارك' : 'تنتظرك', WAIT[S.role]], ['docs', 'ناقص مستندات', x => role('appraiser') && x.missing.length > 0], ['sent', 'عند اللجنة', x => !role('committee') && x.status === 'sent'], ['back', 'أُعيدت للمقيّم', x => role('committee') && x.status === 'back'], ['objection', 'اعتراضات', x => x.status === 'objection'], ['done', 'صدر قرار اللجنة', DONE], ['all', 'الكل', () => true]];
const ST_PILL = { draft: 'warning', back: 'warning', sent: 'warning', objection: 'warning', decided: 'ok', final: 'ok' };
const simTag = t => EV(t) === 'sim' ? ' ' + evTag('sim') : '';
let tab = null, ask = null;
const nextOf = x => role('appraiser') && x.status === 'draft' ? 'أكمل الطلب' : role('appraiser') && x.status === 'back' ? 'عدّل الطلب' : role('committee') && x.status === 'sent' ? 'راجع وقرّر' : x.status === 'objection' && !role('admin') ? (role('committee') ? 'قرّر في الاعتراض' : 'راجع الاعتراض') : DONE(x) || x.status === 'objection' ? 'افتح الملف' : 'افتح الطلب';
// المقيّم يمسح ما لم يرسله، ومسؤول النظام يمسح أي طلب تجريبي
const canDel = x => role('admin') || role('appraiser') && (x.status === 'draft' || x.status === 'back');
function openReq(q) {
  newValuation(); S.form = clone(q.form); S.req = { id: q.id, docs: Object.assign({}, q.docs), inspect: q.inspect ? clone(q.inspect) : null }; S.review = null; S.pm = q.pm || '';
  ctx.compute(false); location.replace('#valuation' + (S.result && S.result.ok ? '/4' : ''));
}
const missText = x => x.missing.length ? `ناقص ${x.missing.length === 1 ? 'مستند واحد' : x.missing.length === 2 ? 'مستندان' : x.missing.length + ' مستندات'}` : '';
function vList(root) {
  const all = E.workList(role('committee')).filter(x => !role('committee') || x.status !== 'draft'), T = TABS(), com = role('committee'), hit = k => T.find(t => t[0] === k)[2];
  if (tab && !all.some(hit(tab))) tab = null;
  const cur = tab || (all.some(T[0][2]) ? 'todo' : 'all'), L = all.filter(hit(cur));   // ما لم يختر المستخدم تبويبًا يُفتح على ما ينتظر إجراء
  const row = x => { const nm = E.reqName(x.id); return `<tr data-req="${esc(x.id)}"><td data-l="الطلب"><span><b class="nb">${nm}</b><br><span class="nb small muted">${fdate(x.at)}</span></span></td>
      <td data-l="العقار"><span>${esc(x.summary)}${simTag(x.type)}</span></td>
      <td data-l="تقدير النظام" class="n">${short(x.estimate)}</td>
      <td data-l="قيمة اللجنة" class="n"><span>${x.approved ? `<b>${short(x.approved)}</b><br><span class="muted small">${x.d.first ? `كانت ${short(x.d.first.approved)}` : vsEst(x.approved, x.estimate)}</span>` : '<span class="muted">لم تقرر بعد</span>'}</span></td>
      <td data-l="الحالة"><span>${pill(ST_PILL[x.status], x.statusAr)}${x.missing.length ? `<br><span class="small${DONE(x) ? ' qmiss' : ''}">${missText(x)}</span>` : ''}${x.due ? `<br><span class="small">${dueText(x.due)}</span>` : ''}${x.watch ? `<br><span class="small">راجعه بعناية: ${esc(x.watch)}</span>` : ''}</span></td>
      <td data-l="الخطوة التالية" class="objc"><span class="qact">${ask === x.id ? `<span class="small">تمسح ${nm} نهائيًا؟</span><button type="button" class="btn sm danger" data-del="${esc(x.id)}">نعم، امسحه</button><button type="button" class="btn sm" data-keep>إلغاء</button>` : `<a class="btn sm${WAIT[S.role](x) ? ' primary' : ''}" href="${esc(reqHref(x))}">${nextOf(x)}</a>${canDel(x) ? `<button type="button" class="linkbtn" data-ask="${esc(x.id)}" aria-label="امسح ${nm}">امسح</button>` : ''}`}</span></td></tr>`; };
  root.innerHTML = (all.length ? `
  <div class="panel" id="queue"><div class="phead"><h2>${role('appraiser') ? 'طلباتك' : com ? 'الطلبات المرسلة' : 'كل الطلبات'}</h2><span class="sub">الأهم أولًا.</span>${role('appraiser') ? '<div class="end"><button type="button" class="btn sm primary" data-new>قيّم عقارًا جديدًا</button></div>' : ''}</div>
    <div class="qtabs" role="group" aria-label="حالة الطلب">${T.map(t => { const n = all.filter(t[2]).length; return !n ? '' : `<button type="button" data-tab="${t[0]}" aria-pressed="${t[0] === cur}">${t[1]} <b>${n}</b></button>`; }).join('')}</div>
    <div class="scroll"><table class="tbl cards" id="dec-table"><thead><tr><th>الطلب</th><th>العقار</th><th class="n">تقدير النظام</th><th class="n">قيمة اللجنة</th><th>الحالة</th><th>الخطوة التالية</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>
    ${role('admin') ? '<p class="note">المسح متاح لأن هذه نسخة تجريبية، ويُكتب في السجل.</p>' : ''}</div>` : `
  <div class="empty" id="dec-empty"><h2>لا توجد طلبات بعد</h2>${role('appraiser') ? '<p>كل عقار تقيّمه وتحفظه يظهر هنا، ومعه ما ينقصه والخطوة التالية.</p><div class="actions" style="margin-top:14px"><button type="button" class="btn primary" data-new>ابدأ تقييم عقار</button></div>' : '<p>يظهر هنا كل طلب يرسله المقيّم إلى اللجنة.</p>'}</div>`) + (!role('admin') ? '' : `
  <details class="panel fold" id="audit"><summary><h2>سجل كل ما حدث في النظام (${E.state.audit.length})</h2></summary><div class="scroll"><table class="tbl"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>التفاصيل</th></tr></thead><tbody>${E.state.audit.map(a => `<tr><td class="nb">${ftime(a.at)}</td><td>${esc(a.by)}</td><td>${esc(a.action)}</td><td class="muted">${esc(a.detail)}</td></tr>`).join('')}</tbody></table></div></details>`);
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const focus = q => { const e = $(q, root.isConnected ? root : document) || $(q); if (e) e.focus(); };
    if (b.hasAttribute('data-new')) { newValuation(); go(1); }
    else if (b.dataset.tab) { tab = b.dataset.tab; ask = null; ctx.render(); $(`[data-tab="${tab}"]`).focus(); }
    else if (b.dataset.ask) { ask = b.dataset.ask; ctx.render(); focus('[data-keep]'); }
    else if (b.hasAttribute('data-keep')) { const id = ask; ask = null; ctx.render(); focus(`[data-ask="${id}"]`); }
    else if (b.dataset.del) {
      const id = b.dataset.del, nm = E.reqName(id), r = E.removeRequest(id, USER()); ask = null;
      if (r && (S.req.id === id || S.decision && S.decision.id === r.decisionId || S.review && S.review === r.decisionId)) newValuation();
      saveLocal(); ctx.render(); toast(`مُسح ${nm}.`); focus('.qtabs button, [data-new]');
    }
  });
}

/* ---------- متابعة الطلب: ماذا حدث، ومتى، ومن ---------- */
function eventsOf(d) {
  const q = E.state.requests.find(x => x.decisionId === d.id), f = d.first || d, o = d.objection, L = (q ? q.log.filter(x => !/قرار اللجنة/.test(x.t)) : []).map(x => [x.at, x.t, x.by]);
  L.push([f.at, `${E.outcomeAr(d)}: ${full(f.approved)}`, f.by]);
  if (o) { L.push([o.at, `سُجّل اعتراض: ${o.reasonAr}`, o.by]); if (o.result) L.push([o.result.at, `القرار النهائي: ${o.status === 'amended' ? 'القيمة ' + full(o.result.value) : 'القيمة كما هي'}`, o.result.by]); }
  return L.sort((x, y) => x[0] < y[0] ? -1 : 1);
}
const trackHTML = d => `<details class="panel fold" id="track"><summary><h2>متابعة الطلب</h2></summary><ol class="track">${eventsOf(d).map(x => `<li><b>${esc(x[1])}</b><small>${ftime(x[0])} · ${esc(x[2])}</small></li>`).join('')}${state(d) === 'open' ? `<li class="wait"><b>ينتظر القرار النهائي</b><small>الميعاد ${fdate(d.objection.due)}: ${dueText(d.objection.due)}</small></li>` : ''}</ol></details>`;

/* ---------- ملف الأدلة: كل ما بُنيت عليه القيمة في مستند واحد للطباعة ---------- */
function vEvidence(root, d) {
  const q = E.state.requests.find(x => x.decisionId === d.id), f = d.first || d, o = d.objection, v = d.form ? E.valuate(ctx.inputOf(d.form)) : null, ok = v && v.ok, ev = EV(d.type), real = ev === 'real', money0 = x => full(x);
  const Q = real ? E.qualityAsk() : null, all = Q && Q.all, T = E.docsFor(d.type), I = q && q.inspect, F = Object.assign({}, d.form, d.form && d.form.doc), loc = [F.gov, F.street, F.floor && 'الدور ' + F.floor, F.year && 'سنة البناء ' + F.year, F.cond && E.COND[F.cond] && 'الحالة: ' + E.COND[F.cond]].filter(Boolean);
  const sec = (n, t, body) => `<section class="evsec"><h3 class="h3">${n}. ${t}</h3>${body}</section>`;
  const same = ok && Math.abs(v.market.value / d.estimate - 1) <= .005;
  let n = 0; const S1 = [];
  S1.push(sec(++n, 'العقار', kv([['الوصف', esc(d.summary)], loc.length && ['بيانات إضافية', loc.map(esc).join('، ')], ['مصدر الأسعار', real ? 'إعلانات بيع فعلية (أسعار عرض)' : ev === 'official' ? 'أسعار طرح رسمية معلنة' : 'سجلات تجريبية، ليست أسعار سوق']])));
  S1.push(sec(++n, 'كيف وصل النظام إلى الرقم', ok ? kv(v.market.methods.map(m => [esc(m.ar), `${money0(m.value)} <span class="muted">(${esc(m.note)})</span>`]).concat([[same ? 'التقدير' : 'التقدير الآن', `<b>${money0(v.market.value)}</b>، والنطاق المرجّح ${short(v.market.low)} – ${short(v.market.high)}`], !same && ['التقدير وقت القرار', money0(d.estimate)], ['الموثوقية', `${v.confidence.gradeAr} (${v.confidence.score} من 100)`], v.rent.ok && [`${ctx.rentName(v)} في الشهر`, money0(v.rent.monthly)]])) + (!same ? `<p class="small muted">${d.rawEstimate && Math.abs(d.rawEstimate / d.estimate - 1) > 5e-4 ? 'كان التقدير وقت القرار يتأثر بقرارات سابقة في المنطقة. أُلغي هذا الأثر.' : 'يختلف الرقمان إذا تغيّرت الأسعار أو الأرقام المرجعية بعد القرار.'}</p>` : '') : `<p>${money0(d.estimate)} وقت القرار. ${d.form ? 'النظام الآن لا يُصدر تقديرًا لهذا العقار: ' + esc(v.reasons[0]) : 'سُجّل القرار دون بيانات العقار الكاملة، فلا يمكن عرض خطوات الحساب.'}</p>`));
  if (ok) S1.push(sec(++n, `العقارات المشابهة (${v.comparables.length})`, `<div class="scroll"><table class="tbl cards" id="ev-comps"><thead><tr><th>${ev === 'official' ? 'القطعة' : 'الإعلان'}</th><th>المكان</th><th class="n">المساحة</th><th class="n">سعر المتر</th><th class="n">بعد تعديل الفروق</th></tr></thead><tbody>${v.comparables.map(c => `<tr><td data-l="الإعلان"><span><bdi>${esc(c.source)}</bdi>${c.ref ? ` <bdi>#${esc(c.ref)}</bdi>` : ''}</span></td><td data-l="المكان">${esc(c.sector && c.sector !== '—' ? c.sector : c.district)}</td><td data-l="المساحة" class="n">${ctx.n0(c.units)}</td><td data-l="سعر المتر" class="n">${ctx.n0(c.ppu)}</td><td data-l="بعد تعديل الفروق" class="n"><b>${ctx.n0(c.adjPpu)}</b></td></tr>`).join('')}</tbody></table></div>`));
  if (ok && v.check) S1.push(sec(++n, 'مقارنة بسعر منشور', `<p>سعر المتر عندنا <b>${ctx.n0(v.market.ppu)}</b> جنيه. المنشور لـ${E.UNIT_CLS[v.check.cls][0]} ${esc(v.check.place || v.district.ar)}: ${ctx.n0(v.check.med)}، والمعتاد من ${ctx.n0(v.check.lo)} إلى ${ctx.n0(v.check.hi)}. المصدر: ${ctx.ptSrc(v.check)}.</p>`));
  if (all && all.ok) S1.push(sec(++n, 'دقة النظام', `<p>جرّبنا النظام على ${all.n} إعلانًا لم يرها. التشتت (<bdi>COD</bdi>) ${all.cod.toFixed(1)}، والمقبول في معيار <bdi>IAAO</bdi> حتى ${E.IAAO.cod.residential}. ${all.cod > E.IAAO.cod.residential ? 'لم نصل إليه بعد.' : 'داخل الحد.'}</p>`));
  S1.push(sec(++n, 'المستندات والمعاينة', q ? `<ul class="evdocs">${T.map(x => `<li class="${q.docs[x.key] ? '' : 'no'}">${esc(x.ar)}: ${q.docs[x.key] ? 'مستلم' : 'ناقص'}</li>`).join('')}</ul>${I ? `<p class="small">المعاينة: ${E.INSPECT.items.filter(x => I.r[x[0]]).map(x => `${x[1]} ${I.r[x[0]]} من 4`).join('، ') || 'بلا درجات'}${I.by ? ' · ' + esc(I.by) : ''}${I.date ? '، ' + fdate(I.date) : ''}</p>` : '<p class="small muted">لم تُسجَّل معاينة.</p>'}` : '<p class="muted">لم تُسجَّل مستندات مع هذا القرار.</p>'));
  S1.push(sec(++n, 'قرار اللجنة', kv([['القرار', E.outcomeAr(d)], ['قيمة اللجنة', `<b>${money0(f.approved)}</b>، ${vsEst(f.approved, d.estimate)}`], ['السبب', esc(f.reason) + (f.notes ? ' · ' + esc(f.notes) : '')], ['أخذ القرار', `${esc(f.by)}، ${fdate(f.at)}`]])));
  if (o) S1.push(sec(++n, 'الاعتراض', kv(objRows(o).concat([o.re && ['التقدير بعد تصحيح البيانات', `${money0(o.re.estimate)}${o.re.changes.length ? ` (تغيّر: ${o.re.changes.map(esc).join('، ')})` : ''}`], o.result && ['القرار النهائي', `<b>${money0(o.result.value)}</b> · ${esc(o.result.reason)} · ${esc(o.result.by)}، ${fdate(o.result.at)}`]]))));
  S1.push(sec(++n, 'ما حدث بالترتيب', `<ol class="track">${eventsOf(d).map(x => `<li><b>${esc(x[1])}</b><small>${ftime(x[0])} · ${esc(x[2])}</small></li>`).join('')}</ol>`));
  root.innerHTML = `<div class="stack"><article class="panel report" id="evidence"><header><div><h2>ملف أدلة ${E.reqName(d.id)}</h2><p class="small muted">أُعدّ يوم ${fdate(new Date().toISOString())} لعرضه على لجنة الطعن</p></div>${simTag(d.type)}</header>
    <div class="approved"><span>القيمة الحالية</span><b>${full(d.approved)}</b><small>${o ? (o.status === 'open' ? 'عليها اعتراض قيد المراجعة' : o.status === 'amended' ? 'عُدّلت بعد اعتراض' : 'بقيت كما هي بعد اعتراض') : 'لا يوجد اعتراض'}</small></div>
    ${S1.join('')}<div class="signs"><span>مقرر اللجنة</span><span>عضو اللجنة</span><span>رئيس اللجنة</span></div>
    <p class="note">التقدير الآلي استرشادي، والقرار للجنة. لا يحتوي الملف على اسم صاحب العقار.</p></article>
    <div class="stepnav"><button type="button" class="btn primary" id="ev-print">اطبع الملف أو احفظه PDF</button><a class="btn" href="#decisions/${esc(d.id)}">رجوع للملف</a></div></div>`;
  root.addEventListener('click', ev => { if (ev.target.id === 'ev-print') window.print(); });
}
const evBar = d => `<div class="panel evbar" id="ev-bar"><div><h2>للطباعة</h2><p class="small muted">التقرير ملخص القيمة في صفحة. وملف الأدلة كل ما بُنيت عليه، ويلزم عند الاعتراض.</p></div><div class="actions">${d.form ? `<a class="btn" href="#decisions/${esc(d.id)}/report">افتح التقرير</a>` : ''}<a class="btn" href="#decisions/${esc(d.id)}/evidence">افتح ملف الأدلة</a></div></div>`;

/* ---------- ملف الاعتراض ---------- */
const STEPS = ['تسجيل الاعتراض', 'مراجعة الأسباب', 'القرار النهائي'];
const stepsBar = cur => `<ol class="osteps" aria-label="خطوات الاعتراض">${STEPS.map((s, i) => `<li class="${i + 1 < cur ? 'done' : i + 1 === cur ? 'on' : ''}"${i + 1 === cur ? ' aria-current="step"' : ''}><span class="num">${i + 1 < cur ? '✓' : i + 1}</span><span><b>${s}</b></span></li>`).join('')}</ol>`;
const fld = (id, label, attrs, wide) => `<div class="field${wide ? ' wide' : ''}"><label for="${id}">${label}</label><input id="${id}" ${attrs}></div>`;
const head = d => { const f = d.first || d; return `<div class="panel" id="obj-dec"><div class="phead"><h2>${E.reqName(d.id)}</h2><span class="sub">${esc(d.summary)}${simTag(d.type)}</span></div>${kv([['القرار', `<b>${E.outcomeAr(d)}</b>`], ['تقدير النظام', full(d.estimate)], ['قيمة اللجنة', `<b>${full(f.approved)}</b>، ${vsEst(f.approved, d.estimate)}`], ['السبب', esc(f.reason) + (f.notes ? ' · ' + esc(f.notes) : '')], ['أخذ القرار', `${esc(f.by)}، ${fdate(f.at)}`]])}</div>`; };
// المستندات بعد القرار: يُكمَل الناقص من هنا
function fileDocs(d) {
  const q = E.reqOf(d); if (!q) return ''; const L = E.docsFor(d.type), n = L.filter(x => q.docs[x.key]).length;
  if (!role('appraiser')) return `<div class="panel" id="file-docs"><div class="phead"><h2>المستندات</h2><span class="chip">${n} من ${L.length}</span>${n < L.length ? `<span class="sub">ناقص: ${L.filter(x => !q.docs[x.key]).map(x => esc(x.ar)).join('، ')}. يستكملها المقيّم.</span>` : ''}</div></div>`;
  return `<${n < L.length ? 'div class="panel"' : 'details class="panel fold"'} id="file-docs">${n < L.length ? `<div class="phead"><h2>المستندات</h2><span class="chip">${n} من ${L.length}</span><span class="sub">ضع علامة على ما وصل.</span></div>` : '<summary><h2>المستندات مكتملة</h2></summary>'}<div class="doclist">${L.map(x => `<label><input type="checkbox" data-fdoc="${x.key}"${q.docs[x.key] ? ' checked' : ''}><span>${esc(x.ar)}</span></label>`).join('')}</div></${n < L.length ? 'div' : 'details'}>`;
}
// على الشاشة: ما يحتاجه من يقرر. باقي التواريخ والأسماء في ملف الأدلة
const objShort = o => [['السبب', esc(o.reasonAr)], ['التفاصيل', esc(o.details)], o.docs && ['المستندات', esc(o.docs)], o.claimed && ['القيمة التي يطلبها', full(o.claimed)], ['قُدّم يوم', `${fdate(o.receivedAt)} ${o.late ? pill('warning', 'بعد ميعاد 60 يومًا') : pill('ok', 'في الميعاد')}`], ['سجّله', esc(o.by)]];
const objRows = o => [['سبب الاعتراض', esc(o.reasonAr)], ['التفاصيل', esc(o.details)], o.docs && ['المستندات', esc(o.docs)], o.claimed && ['القيمة التي يطلبها', full(o.claimed)], ['إخطار صاحب العقار بالقيمة', fdate(o.notifiedAt)], ['تقديم الاعتراض', `${fdate(o.receivedAt)} ${o.late ? pill('warning', 'بعد ميعاد 60 يومًا') : pill('ok', 'في الميعاد')}`], ['سجّله', esc(o.by)]];

function addHTML(d) {
  return `<details class="panel fold" id="obj-add"><summary><h2>سجّل اعتراضًا على هذا القرار</h2></summary>${stepsBar(1)}<form id="obj-form" novalidate style="margin-top:14px"><p class="small muted" style="margin-bottom:10px">لا تكتب اسم صاحب العقار ولا رقم هاتفه.</p>
    <div class="form"><div class="field"><label for="o-reason">سبب الاعتراض</label><select id="o-reason"><option value="">اختر السبب</option>${Object.keys(E.OBJ_REASONS).map(k => `<option value="${k}">${E.OBJ_REASONS[k]}</option>`).join('')}</select></div>
      ${fld('o-claimed', 'القيمة التي يطلبها بالجنيه (اختياري)', 'type="number" min="1" step="1000" inputmode="numeric"')}
      <div class="field wide"><label for="o-details">تفاصيل الاعتراض</label><textarea id="o-details" rows="3" maxlength="600" placeholder="مثال: المساحة في عقد الملكية 140 م²، والمسجّل 150 م²."></textarea></div>
      ${fld('o-docs', 'المستندات المقدَّمة (اختياري)', 'type="text" maxlength="200" placeholder="مثال: عقد الملكية، صور المعاينة"', true)}
      ${fld('o-notified', 'تاريخ إخطار صاحب العقار بالقيمة', `type="date" max="${day()}" min="${day(d.first ? d.first.at : d.at)}"`)}
      ${fld('o-received', 'تاريخ تقديم الاعتراض', `type="date" max="${day()}" value="${day()}"`)}
      ${fld('o-by', 'اسم الموظف', 'type="text" maxlength="60" autocomplete="off"')}</div>
    <p class="note">للاعتراض 60 يومًا من الإخطار، ثم 30 يومًا للقرار: ${link(LAW, 'قانون الضريبة على العقارات المبنية، المادتان 16 و17 بعد تعديل 2026')}. الجهات الأخرى تطبّق مواعيدها.</p>
    <div class="errors" id="o-err" role="alert" hidden></div>
    <div class="actions" style="margin-top:14px"><button type="submit" class="btn primary">سجّل الاعتراض</button></div></form></details>`;
}
function reHTML(d) {
  const o = d.objection, r = o.re, me = role('appraiser');
  return `<div class="panel" id="obj-re"><div class="phead"><h2>${me ? 'هل بيانات العقار فيها خطأ؟' : 'مراجعة المقيّم لبيانات العقار'}</h2><span class="sub">${me ? 'صحّحها وأعد الحساب. لو البيانات صحيحة، لا يلزم منك شيء.' : r ? '' : 'لم يُعد المقيّم الحساب حتى الآن.'}</span></div>
    ${r ? `<div class="mix" id="re-cmp"><div><span>التقدير الأول</span><b>${full(d.estimate)}</b><small>${esc(d.summary)}</small></div><div><span>التقدير بعد التصحيح</span><b>${full(r.estimate)}</b><small>${esc(r.summary)}</small></div><div><span>الفرق</span><b>${pct(r.estimate / d.estimate - 1)}</b><small>${r.changes.length ? 'تغيّر: ' + r.changes.map(esc).join('، ') : 'البيانات نفسها. الفرق من تحديث الأسعار.'}</small></div></div>` : ''}
    ${!me ? '' : d.form ? `<div class="actions"><button type="button" class="btn${r ? '' : ' primary'}" id="o-re">${r ? 'أعد الحساب مرة أخرى' : 'صحّح البيانات وأعد الحساب'}</button></div>` : '<p class="note">هذا القرار سُجّل دون بيانات العقار الكاملة، فلا يمكن إعادة حسابه من هنا.</p>'}</div>`;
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
    <p class="note">يقرر شخص غير من أخذ القرار الأول وغير من سجّل الاعتراض (${link('https://manshurat.org/node/63714', 'المادة 17')}). القرار نهائي ولا يُعدَّل بعد تسجيله.</p>
    <div class="errors" id="o-err2" role="alert" hidden></div>
    <div class="actions" style="margin-top:14px"><button type="submit" class="btn primary">سجّل القرار النهائي</button><a class="btn" href="#decisions">رجوع للطلبات</a></div></form>`;
}
function doneHTML(d) {
  const o = d.objection, r = o.result, f = d.first || d;
  return `<article class="panel report" id="obj-report"><header><div><h2>نتيجة إعادة النظر في التقييم</h2><p class="small muted">${E.reqName(d.id)} · ${fdate(r.at)} · ${esc(r.by)}</p></div>${simTag(d.type)}</header>
    <div class="approved"><span>القيمة النهائية</span><b>${full(d.approved)}</b><small>${o.status === 'amended' ? `عُدّلت من ${full(f.approved)} (${pct(d.approved / f.approved - 1)})` : 'بقيت القيمة كما هي'}</small></div>
    <section><h3 class="h3">سبب القرار</h3><p>${esc(r.reason)}</p></section>
    <div class="grid2 even"><section><h3 class="h3">الاعتراض</h3>${kv(objRows(o))}</section><section><h3 class="h3">القرار الأول</h3>${kv([['العقار', esc(d.summary)], ['القيمة', full(f.approved)], ['تقدير النظام وقتها', full(d.estimate)], o.re && ['التقدير بعد تصحيح البيانات', `${full(o.re.estimate)}${o.re.changes.length ? ` (تغيّر: ${o.re.changes.map(esc).join('، ')})` : ''}`], ['السبب', esc(f.reason)], ['أخذ القرار', `${esc(f.by)}، ${fdate(f.at)}`]])}</section></div>
    <div class="signs"><span>مقرر اللجنة</span><span>عضو اللجنة</span><span>رئيس اللجنة</span></div>
    <p class="note">التقدير الآلي استرشادي، والقرار للجنة. قرار لجنة الطعن نهائي، والطعن عليه يكون أمام المحكمة المختصة (المادة 17).</p></article>
    <div class="stepnav"><button type="button" class="btn primary" id="o-print">اطبع النتيجة أو احفظها PDF</button><a class="btn" href="#decisions">رجوع للطلبات</a></div>`;
}
let mode = 'uphold', last = null;
function vFile(root, d) {
  if (last !== d.id) { mode = 'uphold'; last = d.id; }
  const o = d.objection, st = state(d);
  if (role('committee') && st === 'open' && o.re && o.fresh) { mode = 'amend'; delete o.fresh; }
  root.innerHTML = `<div class="stack">${st ? stepsBar(st === 'open' ? (o.re ? 3 : 2) : 4) : ''}${st && st !== 'open' ? doneHTML(d) : `${head(d)}${!st ? fileDocs(d) + (role('appraiser') ? addHTML(d) : '') + evBar(d) : `<div class="panel" id="obj-info"><div class="phead"><h2>الاعتراض</h2></div>${kv(objShort(o))}</div>${reHTML(d)}${role('committee') ? decideHTML(d) : `<div class="panel" id="obj-wait"><div class="phead"><h2>القرار النهائي عند لجنة المراجعة</h2><span class="sub">ميعاده ${fdate(o.due)}: ${dueText(o.due)}.</span></div>${role('appraiser') ? '<div class="actions"><button type="button" class="btn" data-role="committee">للتجربة: افتحه بصفة اللجنة</button></div>' : ''}</div>`}`}`}${st ? evBar(d) : ''}${trackHTML(d)}${st ? '' : '<div class="stepnav"><a class="btn" href="#decisions">رجوع للطلبات</a></div>'}</div>`;
  const fail = (id, r) => { const e = $(id, root); e.textContent = r.error; e.hidden = false; const f = r.field && $('#o-' + r.field, root); if (f) f.focus(); };
  const val = id => ($(id, root) || {}).value;
  root.addEventListener('submit', ev => {
    ev.preventDefault();
    if (ev.target.id === 'obj-form') {
      const r = E.addObjection(d.id, { reason: val('#o-reason'), details: val('#o-details'), docs: val('#o-docs'), claimed: val('#o-claimed'), notifiedAt: val('#o-notified'), receivedAt: val('#o-received'), by: val('#o-by') });
      if (!r.ok) return fail('#o-err', r);
      saveLocal(); toast('سُجّل الاعتراض، ووصل إلى لجنة المراجعة.');
    } else {
      const r = E.resolveObjection(d.id, { outcome: mode === 'amend' ? 'amended' : 'upheld', value: mode === 'amend' ? val('#o-value') : d.approved, reason: val('#o-why'), by: val('#o-judge') });
      if (!r.ok) return fail('#o-err2', r);
      S.review = null; saveLocal(); toast('سُجّل القرار النهائي.');
    }
    ctx.render(); $('#main').scrollTop = 0;
  });
  root.addEventListener('change', ev => { const k = ev.target.dataset.fdoc; if (!k) return; const q = E.setDoc(E.reqOf(d).id, k, ev.target.checked, USER()); if (S.req.id === q.id) S.req.docs[k] = ev.target.checked; saveLocal(); ctx.render(); const e = $(`[data-fdoc="${k}"]`); if (e) e.focus(); });
  root.addEventListener('change', ev => { if (ev.target.name !== 'omode') return; const why = val('#o-why'), by = val('#o-judge'); mode = ev.target.value; ctx.render(); $('#o-why').value = why; $('#o-judge').value = by; $(`[name="omode"][value="${mode}"]`).focus(); });
  root.addEventListener('click', ev => {
    if (ev.target.id === 'o-print') window.print();
    if (ev.target.id === 'o-re') { newValuation(); S.form = JSON.parse(JSON.stringify(o.re && o.re.form || d.form)); S.review = d.id; go(1); }
  });
}
return function vDecisions(root, arg, sub) {
  const q = arg && E.state.requests.find(x => x.id === arg), d = arg && E.state.decisions.find(x => x.id === (q ? q.decisionId : arg));
  if (q && !d) return role('appraiser') && !q.sent && q.form ? openReq(q) : ctx.vCase(root, q);
  if (arg && !d) history.replaceState(null, '', '#decisions');
  if (d && sub === 'report') return ctx.vReport(root, d);
  return d ? sub === 'evidence' ? vEvidence(root, d) : vFile(root, d) : vList(root);
};
};
