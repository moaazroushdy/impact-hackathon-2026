// العرض المختصر: 13 شريحة. يكتب project/ ونسخة محلية للطباعة
const fs = require('fs'), path = require('path'); const R = __dirname, S = path.join(R, 'project/slides'); fs.rmSync(S, { recursive: true, force: true }); fs.mkdirSync(S, { recursive: true });
const URLS = fs.existsSync(R + '/urls.json') ? JSON.parse(fs.readFileSync(R + '/urls.json')) : {};
const TEAM = fs.existsSync(R + '/team.json') ? JSON.parse(fs.readFileSync(R + '/team.json')) : null;
const css = `:root{--paper:#F6F8F7;--ink:#10272E;--ink2:#48606A;--petrol:#0D3F49;--ochre:#8A5614;--gold:#E6AC60;--sand:#F5E9D6;--line:#C3D0CE}
section{background:var(--paper);color:var(--ink);font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;padding:100px 128px 132px;display:flex;flex-direction:column;gap:56px;line-height:1.5}
h1,h2,h3,p,ul{margin:0}
h1{font-size:190px;font-weight:700;line-height:1.3}
h2{font-size:64px;font-weight:700;line-height:1.35}
h3{font-size:42px;font-weight:700;line-height:1.4}
p{font-size:32px;line-height:1.5}
ul{padding:0 40px 0 0;font-size:38px;line-height:1.5}
li{margin:0 0 26px}
li::marker{color:var(--ochre)}
.mute{color:var(--ink2)}
.foot{position:absolute;bottom:52px;right:128px;width:1500px;font-size:24px;color:var(--ink2);line-height:1.4}
.pg{position:absolute;bottom:52px;left:128px;width:80px;text-align:left;font-size:24px;line-height:1.4;color:var(--ink2)}
.dark{background:var(--petrol);color:#F1F6F5}
.dark .foot,.dark .pg,.dark .mute{color:#BCD3D3}
.sandbg{background:var(--sand)}
.row{display:flex;gap:64px}
.col{display:flex;flex-direction:column;gap:16px}
.grow{flex:1}
.mid{align-items:center}
.gold{color:var(--gold)}
.ochre{color:var(--ochre)}
.huge{font-size:150px;font-weight:700;line-height:1.25}
.big{font-size:84px;font-weight:700;line-height:1.25;color:var(--petrol)}
.sub{font-size:40px;line-height:1.5}
.hair{border-top:2px solid var(--line);padding-top:26px}
.hairs{border-top:2px solid #D9BE93;padding-top:34px}
.panel{background:var(--petrol);color:#F1F6F5;border-radius:24px;padding:44px 52px}
.panel .mute{color:#BCD3D3}
.dot{width:84px;height:84px;border-radius:42px;background:var(--petrol);display:flex;align-items:center;justify-content:center}
.dot p{color:#F1F6F5;font-size:40px;font-weight:700}
.shot{border-radius:20px;border:2px solid var(--line)}
.bar{height:64px;border-radius:8px 0 0 8px}
.tag{font-size:32px;font-weight:600;color:var(--ochre)}
.todo{background:#FFF1C4;border-radius:16px;padding:26px 32px}
.src p{font-size:30px}
.roomy{gap:88px}
.roomy h3{font-size:50px}
.roomy p{font-size:37px}
.roomy .sub{font-size:44px}
.roomy .tag{font-size:32px}
.roomy .foot,.roomy .pg{font-size:24px}
.roomy .dot{width:104px;height:104px;border-radius:52px}
.roomy .dot p{font-size:48px}
.tall ul{font-size:42px}
.tall li{margin:0 0 34px}
`;
fs.writeFileSync(R + '/project/deck.css', css);
const img = (k, w, h, alt, c = 'shot') => `<img class="${c}" src="{{${k}}}" alt="${alt}" style="width:${w}px;height:${h}px;object-fit:contain">`;
const foot = t => `<p class="foot">${t}</p>`, a = (u, t) => `<a href="${u}">${t}</a>`;
const L = { law: 'https://www.aldhshan.com/2026/11/3-2026-196-2008.html', mas: 'https://www.masrawy.com/news/news_economy/details/2026/11/9/3076078/', bal: 'https://www.elbalad.news/6865385', hf: 'https://huggingface.co/datasets/elsiddik/egypt-real-estate-prices-compounds-2026', kr: 'https://www.kaggle.com/datasets/waddahali/real-estate-listings', ks: 'https://www.kaggle.com/datasets/hassankhaled21/egyptian-real-estate-listings', iaao: 'https://www.audits2.ga.gov/wp-content/uploads/2024/08/Standard_on_Ratio_Studies.pdf' };
const ul = x => `<ul>${x.map(t => `<li>${t}</li>`).join('')}</ul>`;
const ic = { // أيقونات بسيطة بخط واحد
  src: 'M18 8h28l14 14v50H18zM46 8v14h14M28 38h22M28 50h22M28 62h12', com: 'M34 14a11 11 0 1 0 .1 0M10 70c0-16 9-26 24-26s24 10 24 26M54 30l7 7 13-14',
  test: 'M8 70h64M20 70V46M34 70V32M48 70V52M62 70V16', time: 'M40 10a30 30 0 1 0 .1 0M40 22v18l14 10' };
const icon = (k, t) => `<svg aria-label="${t}" width="88" height="88" viewBox="0 0 80 80"><path d="${ic[k]}" fill="none" stroke="#8A5614" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const arrow = '<svg aria-label="سهم إلى الخطوة التالية" width="60" height="40" viewBox="0 0 60 40"><path d="M56 20H6M20 6L6 20l14 14" fill="none" stroke="#8A5614" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const edge = (k, t, p) => `<div class="row grow hairs" style="gap:36px;align-items:flex-start">${icon(k, t)}<div class="col grow" style="gap:8px"><h3>${t}</h3><p>${p}</p></div></div>`;
const bar = (l, v, col) => `<div class="row mid" style="gap:28px"><p style="width:200px">${l}</p><div class="bar" style="width:${Math.round(v / 35.8 * 620)}px;background:${col}"></div><h3>${v}%</h3></div>`;

const slides = [
  ['cover', 'dark', `<div class="row mid grow" style="gap:40px"><div class="col" style="width:800px;gap:28px"><h1>مُقيِّم</h1><h2>قيمة استرشادية للعقار،<br><span class="gold">ولكل رقم مصدره</span></h2><p class="sub mute">للمقيّمين واللجان في الجهات الحكومية</p></div>${img('hero', 824, 742, 'خريطة محافظات مصر، والملوّن منها له أسعار في النموذج الأولي', '')}</div>${foot('المسار RE-01&rlm;: التقييم العقاري الذكي · هاكاثون الذكاء الاصطناعي في المالية العامة')}`],
  ['problem', '', `<h2>لا توجد منظومة موحدة لتقدير قيمة العقارات</h2>
<div class="row" style="gap:88px"><div class="panel col" style="width:640px;justify-content:center;gap:12px"><p class="huge gold">90 يومًا</p><p class="sub">على الأقل بين نشر الخريطة السعرية والعمل بالتقدير الجديد، بنص القانون</p></div>
<div class="col grow" style="gap:30px">${[['نحو 3.5 مليون', 'عقار مسجّل على تطبيق الضريبة العقارية'], ['أكثر من 830 ألف', 'وحدة في إقرارات أول شهرين'], ['نحو 19 ألف', 'موظف في الضرائب العقارية']].map(([n, t]) => `<div class="col hair" style="gap:0"><p class="big">${n}</p><p class="mute">${t}</p></div>`).join('')}</div></div>
${foot(`دليل المسار RE-01&rlm; · ${a(L.law, 'القانون 3 لسنة 2026، المادة 4')} · ${a(L.mas, 'مصراوي، نوفمبر 2026')} · ${a(L.bal, 'صدى البلد، فبراير 2026')}`)}`],
  ['edge', 'sandbg roomy', `<h2>ما يميّز مُقيِّم</h2>
<div class="col" style="gap:76px;padding-top:0"><div class="row" style="gap:88px">${edge('src', 'لا رقم بلا مصدر', 'كل رقم معه مصدره وتاريخه ومن اعتمده. والناقص يظهر ناقصًا.')}${edge('com', 'القرار للجنة', 'كل قرار يُحفظ بسببه واسم من أخذه، بجانب تقدير النظام.')}</div>
<div class="row" style="gap:88px">${edge('test', 'دقة تختبرها بنفسك', 'ارفع عقارات تعرف قيمتها، وتظهر نسبة الخطأ فورًا.')}${edge('time', 'السعر القديم بجوار الحديث', 'قيمة العقار نفسه بأسعار شهرين مختلفين.')}</div></div>
${foot('المزايا الأربع تعمل في النموذج الأولي.')}`],
  ['flow', 'roomy', `<h2>خمس خطوات من بيانات العقار إلى القرار</h2>
<div class="row" style="gap:40px">${[['البيانات', 'نموذج لكل نوع عقار'], ['التقدير', 'قيمة ونطاق وموثوقية'], ['المقارنة', 'حتى 8 عقارات مشابهة'], ['القرار', 'اعتماد أو تعديل'], ['التقرير', 'ملف أدلة للطباعة']].map(([t, p], i) => `<div class="col grow hair" style="gap:18px;padding-top:40px"><div class="dot"><p>${i + 1}</p></div><h3>${t}</h3><p class="mute">${p}</p></div>`).join('')}</div>
<div class="panel row mid" style="gap:56px"><h3 class="gold">ثم الاعتراض وإعادة النظر</h3><p class="sub">60 يومًا للاعتراض، و30 يومًا للقرار</p></div>
${foot(`المواعيد من ${a(L.law, 'القانون 196 لسنة 2008 بعد تعديله، المادتان 16 و17')}`)}`],
  ['estimate', '', `<h2>كل تقدير معه نطاقه ودرجة موثوقيته</h2>
${img('est-card', 1656, 348, 'بطاقة تقدير شقة 120 م² في مدينتي: القيمة السوقية 7.69 مليون جنيه، والإيجار 17,800 جنيه في الشهر')}
<div class="row">${[['السوقية', 'من النموذج و8 إعلانات مشابهة'], ['المرجعية', 'من التكلفة، ولا تظهر ناقصة'], ['الإيجارية', 'شهرية، من إعلانات إيجار']].map(([t, p]) => `<div class="col grow hair" style="gap:4px;padding-top:18px"><h3>${t}</h3><p class="mute">${p}</p></div>`).join('')}</div>
${foot('شاشة من النموذج الأولي، وأسعارها أسعار عرض منشورة.')}`],
  ['ai', 'roomy', `<h2>الذكاء الاصطناعي يقترح، واللجنة تقرر</h2>
<div class="row mid" style="gap:28px">${[['بيانات السوق', '708 إعلانات بيع<br>12,625 إعلان إيجار'], ['نموذج تعلّم آلي', 'يتعلم أثر المكان<br>والمواصفات'], ['تقدير ونطاق', 'مع أهم العوامل<br>المؤثرة'], ['قرار اللجنة', 'موافقة أو تعديل<br>بسبب مكتوب']].map(([t, p], i) => `<div class="col grow hair" style="gap:8px;padding-top:32px"><h3${i === 3 ? ' class="ochre"' : ''}>${t}</h3><p class="mute">${p}</p></div>`).join(arrow)}</div>
<div class="row" style="gap:40px"><div class="panel grow col"><h3 class="gold">يفعل</h3><p class="sub">يوضح لماذا هذا الرقم</p><p class="sub">يُعاد تدريبه على ملف كل شهر</p></div><div class="panel grow col"><h3 class="gold">لا يفعل</h3><p class="sub">لا يعتمد أي قيمة</p><p class="sub">لا يقدّر إذا لم تكفِ البيانات</p></div></div>
${foot(`البيانات: ${a(L.hf, 'إعلانات البيع')} · ${a(L.kr, 'إعلانات الإيجار')}`)}`],
  ['map', 'tall', `<h2>خريطة سعرية من المحافظة إلى الحي</h2>
<div class="row mid" style="gap:88px">${img('map-cairo', 730, 697, 'خريطة سعر متر الشقق في مدن محافظة القاهرة')}<div class="grow">${ul(['سعر المتر للبيع والإيجار', 'الأماكن المتقاربة في السعر تُجمع في منطقة واحدة', 'بيانات قليلة؟ لا يظهر سعر', 'كل سعر قديم محفوظ بشهره'])}</div></div>
${foot('الآن: 11 مدينة في 6 محافظات لأسعار البيع السكني.')}`],
  ['accuracy', '', `<h2>النموذج يقلل الخطأ، ونعلن النسبة كما هي</h2>
<div class="row" style="gap:88px"><div class="col grow" style="gap:20px"><p class="tag">وسيط الخطأ في البيع، اختبار على 453 إعلانًا</p>${bar('بلا نموذج', 29.7, '#A9BBBE')}${bar('<b>مُقيِّم</b>', 23.9, '#0D3F49')}<p class="tag" style="padding-top:22px">مصدر مستقل، 5,179 إعلانًا</p>${bar('بلا نموذج', 35.8, '#A9BBBE')}${bar('<b>مُقيِّم</b>', 33.7, '#0D3F49')}</div>
<div class="panel col" style="width:420px;justify-content:center;gap:8px"><p class="huge gold">18%</p><p class="sub">وسيط الخطأ في إيجار الشقق</p><p class="mute">على 2,052 إعلانًا</p></div></div>
<p class="sub"><b>هدفنا التالي:</b> الاختبار على صفقات فعلية بدل أسعار العرض.</p>
${foot(`${a(L.hf, 'بيانات البيع')} · ${a(L.ks, 'المصدر المستقل')} · ${a(L.kr, 'بيانات الإيجار')} · «بلا نموذج»: سعر متر المدينة المعتاد`)}`],
  ['fit', 'tall', `<h2>المطلوب في الدليل يعمل في نموذج أولي</h2>
<div class="row" style="gap:88px"><div class="col grow" style="gap:28px"><h3 class="ochre">يعمل الآن</h3><div class="hair" style="padding-top:32px">${ul(['إدخال أنواع العقارات الخمسة', 'قيمة سوقية وقيمة إيجارية', 'مقارنة وخريطة سعرية', 'تحديث شهري للأسعار', '22 واجهة تكامل'])}</div></div>
<div class="col grow" style="gap:28px"><h3 class="ochre">في مرحلة التطوير</h3><div class="hair" style="padding-top:32px">${ul(['بيانات فعلية للتجاري والصناعي والفندقي', 'دخول وصلاحيات للمستخدمين', 'واجهة إنجليزية', 'نسخة على رابط مباشر'])}</div></div></div>
${foot('السكني على إعلانات منشورة، والأراضي على أسعار طرح رسمية. التجاري والصناعي والفندقي على بيانات تجريبية، وكل شاشة توضح ذلك.')}`],
  ['impact', '', `<h2>أثر نقيسه: الوقت والاتساق</h2>
<div class="row mid" style="gap:88px"><div class="panel col" style="width:660px;justify-content:center;gap:6px"><p class="sub">دقيقة أقل في دراسة كل وحدة تعادل نحو</p><p class="huge gold">13,800</p><p class="sub">ساعة عمل</p></div>
<div class="col grow" style="gap:24px"><h3 class="ochre">ما سنقيسه</h3>${ul(['زمن دراسة الوحدة', 'فرق القيمة بين لجنتين للعقار نفسه', 'قرب التقدير من قيمة اللجنة', 'نسبة الاعتراضات'])}</div></div>
<div class="col hair" style="gap:6px"><p class="tag">الجهات المستفيدة</p><p class="sub">الضرائب العقارية · الضرائب المصرية · إدارة الأموال المستردة · الخدمات الحكومية</p></div>
${foot(`830 ألف وحدة (${a(L.mas, 'مصراوي، نوفمبر 2026')}) × دقيقة ÷ 60. مثال على الحجم، والقياس الفعلي في التشغيل التجريبي.`)}`],
  ['plan', 'roomy', `<h2>أربعة أسابيع إلى نسخة يجرّبها المقيّمون</h2>
<div class="row" style="gap:48px">${[['البيانات', '10 إلى 16 يناير', 'ملف موثّق لكل نوع عقار'], ['النموذج', '17 إلى 23 يناير', 'نسبة خطأ لكل نوع'], ['المنصة', '24 إلى 30 يناير', 'نسخة على رابط مباشر'], ['الاختبار', '31 يناير إلى 4 فبراير', 'تجربة مع مقيّمين']].map(([t, d, p], i) => `<div class="col grow hair" style="gap:14px;padding-top:40px"><div class="dot"><p>${i + 1}</p></div><p class="tag" style="padding-top:8px">${d}</p><h3>${t}</h3><p class="mute">${p}</p></div>`).join('')}</div>
<div class="panel"><p class="sub"><b class="gold">لا نبدأ من الصفر:</b> الخطوات الخمس والخريطة والإيجار والاعتراض تعمل الآن.</p></div>
${foot('مواعيد مرحلة التطوير من موقع الهاكاثون.')}`],
  ['team', 'tall', `<h2>الفريق واستدامة الحل</h2>
<div class="row" style="gap:88px;align-items:flex-start"><div class="col grow" style="gap:24px">${(TEAM || [1, 2, 3].map(i => ({ name: '[الاسم]', role: i === 1 ? 'قائد الفريق' : '[الدور]', bio: '[المؤهل] · [سنوات الخبرة] · [أهم مشروع]', todo: 1 }))).map(m => `<div class="col ${m.todo ? 'todo' : 'hair'}" style="gap:4px"><h3>${m.name} · ${m.role}</h3><p class="mute">${m.bio}</p></div>`).join('')}</div>
<div class="col grow" style="gap:28px"><h3 class="ochre">لماذا يستمر بعد الهاكاثون؟</h3><div class="hair" style="padding-top:32px">${ul(['يعمل على خادم الجهة، بلا اشتراك لكل مستخدم', 'الموظف يحدّث الأسعار بنفسه', 'يتحسن مع قرارات اللجان'])}</div></div></div>
${foot('مُقيِّم · المسار RE-01')}`],
  ['sources', '', `<h2>المصادر والرخص</h2>
<div class="row src" style="gap:88px;align-items:flex-start"><div class="col grow hair"><h3 class="ochre">البيانات</h3><p>${a(L.hf, 'إعلانات البيع: elsiddik')}، رخصة CC-BY-4.0</p><p>${a(L.kr, 'إعلانات الإيجار: waddahali')}، رخصة CC BY-NC-SA 4.0</p><p>${a(L.ks, 'الاختبار المستقل: hassankhaled21')}، رخصة CC BY-SA 4.0</p><p>حدود المحافظات: مساهمو OpenStreetMap، رخصة ODbL</p></div>
<div class="col grow hair"><h3 class="ochre">القانون والأرقام</h3><p>${a(L.law, 'القانون 3 لسنة 2026 المعدِّل للقانون 196 لسنة 2008')}</p><p>قرار هيئة الرقابة المالية رقم 191 لسنة 2026</p><p>${a(L.iaao, 'معيار IAAO لقياس دقة التقييم')}</p><p>${a(L.mas, 'مصراوي، 9 نوفمبر 2026')} · ${a(L.bal, 'صدى البلد، 10 فبراير 2026')}</p></div></div>
${foot('استفاد المشروع من بيانات وأفكار مشروع «قيمة QIMA».')}`],
];
const notes = {
  cover: 'مُقيِّم أداة مساعدة للمقيّم الحكومي، وليس بديلًا عنه. القرار للجنة.',
  problem: 'نص المادة 4: «وتلتزم المصلحة بنشر تفاصيل الخريطة السعرية الاسترشادية قبل بدء العمل بالتقدير بتسعين يومًا على الأقل».',
  edge: 'من يُدخل سعر الأرض أو تكلفة البناء لا يعتمده. ومن يعتمده يكتب الرقم من المستند بنفسه دون أن يرى ما أُدخل.',
  estimate: 'السوقية متوسط رقمين: توقّع النموذج، ووسيط 8 إعلانات مشابهة بعد تعديل فروقها. المرجعية من تكلفة الأرض والبناء بعد خصم العمر، ولا تظهر قبل اكتمال أرقامها.',
  ai: 'نموذج انحدار للبيع ونموذج منفصل للإيجار. 708 إعلانات صالحة من 1,000 بعد حذف المكرر والخطأ وتحويل التقسيط إلى سعر كاش.',
  map: 'الأماكن التي تتقارب أسعارها في حدود نحو 12% تُجمع في منطقة واحدة. الحد الأدنى 8 إعلانات للمدينة و6 للحي.',
  accuracy: 'الأرقام على أسعار عرض لا صفقات. تشتت التقديرات (COD) الآن 32.6، والحد في معيار IAAO هو 15، وهو هدفنا المرجعي. خطأ إيجار الفيلات 16.8% على 529 فيلا.',
  impact: 'الحساب: 830 ألف دقيقة ÷ 60 = 13,833 ساعة. هو مثال على الحجم، وليس وعدًا. لا يوجد رقم منشور للزمن الحالي، فنقيس خط الأساس أولًا.',
  fit: 'البيانات التجريبية مسموحة في الردود الرسمية على الأسئلة.' };
slides.forEach(([id, c, h], n) => fs.writeFileSync(`${S}/${id}.html`, `<section id="${id}"${c ? ` class="${c}"` : ''} lang="ar" dir="rtl">\n${h}\n<p class="pg">${n + 1}</p>\n${notes[id] ? `<aside>${notes[id]}</aside>\n` : ''}</section>\n`.replace(/\{\{([\w-]+)\}\}/g, (_, k) => URLS[k] || '{{' + k + '}}')));
fs.writeFileSync(R + '/project/deck.json', JSON.stringify({ v: 5, createdOnFiles: { v: 1, at: '2026-12-16T12:30:00Z' }, lists: 'css', format: { v: 1, shared: ['project/deck.css'] }, title: 'مُقيِّم: مقترح المسار RE-01', order: slides.map(s => s[0]), sections: { s1: { description: 'المشكلة وما يميز الحل', start: 'cover' }, s2: { description: 'كيف يعمل ودور الذكاء الاصطناعي', start: 'flow' }, s3: { description: 'الدقة ومطابقة الدليل', start: 'accuracy' }, s4: { description: 'الأثر والخطة والفريق', start: 'impact' } }, cover: 'cover', faces: { 'ibm-plex-sans-arabic': { family: 'IBM Plex Sans Arabic', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap' } }, designSystems: [] }, null, 1));
const local = slides.map(([id]) => fs.readFileSync(`${S}/${id}.html`, 'utf8')).join('').replace(/src="([^"]+)"/g, (m, u) => `src="../shots/${(u.match(/\{\{(.+)\}\}/) || [0, Object.keys(URLS).find(x => URLS[x] === u)])[1]}.png"`);
fs.writeFileSync(R + '/local.html', `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>مُقيِّم: مقترح المسار RE-01</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap"><style>@page{size:1920px 1080px;margin:0}*{-webkit-print-color-adjust:exact}body{margin:0}aside{display:none}section{position:relative;width:1664px;height:848px;overflow:hidden;break-after:page}a{color:inherit}${css}</style></head><body>${local}</body></html>`);
console.log(slides.length, 'slides');
