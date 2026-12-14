#!/usr/bin/env python3
"""Build QIMA presentation: interactive HTML + PPTX (PDF via LibreOffice).
Story per legendary-presentations skill: hook -> stakes -> promise ->
misconception -> solution -> demo -> mechanism -> honest accuracy ->
future scenarios -> Egypt drivers -> optimizer -> why win -> impact ->
plan/ask -> memorable line. Screenshots embedded."""
import base64
import html
import pathlib

TRACK = pathlib.Path(__file__).resolve().parent
SHOTS = TRACK / "app" / "screenshots"


def b64(name):
    return "data:image/png;base64," + base64.b64encode(
        (SHOTS / name).read_bytes()).decode()


SLIDES = [
    dict(k="الدخلة الجامدة", h="83,333 جنيه للمتر… ولا 54,839؟ الاتنين لنفس الشقة",
         b=["وسيط القاهرة الجديدة في 850 إعلانًا حقيقيًا: سعر قائمة 83,333 ج.م/م²",
            "بعد تحويل التقسيط لقيمة نقدية حاضرة: 54,839 ج.م/م²",
            "الفرق 34% ليس خطأ مطبعيًا — إنه وهم التقسيط"],
         note="قول كده: نفس الشقة، رقمان، فرق 34%. لو الدولة قيّمت بالرقم الأول، "
              "الضريبة ظالمة. ولو بالثاني من غير دليل، النزاع مضمون. [pause] "
              "إحنا بنينا اللي بيحسم الرقم بالدليل."),
    dict(k="المخاطر", h="42 مليون وحدة: خطأ صغير في المتر يتراكم لمليارات",
         b=["لجان يدوية وجداول قديمة = قيم متباينة لوحدات شبه متماثلة",
            "نزاعات ضريبية، قرارات أصول دولة بطيئة، ثقة مهزوزة",
            "السؤال ليس «كم السعر؟» بل «أثبت لي الرقم»"],
         note="قول كده: المشكلة مش غياب رقم، المشكلة غياب رقم يتصدق قدام لجنة ومحكمة."),
    dict(k="الوعد", h="قيمة QIMA: كل رقم له دليل",
         b=["في 10 دقائق: إزاي بنقيّم، ضد إيه بنتحقق، وإزاي بنتوقع المستقبل",
            "تطبيق كامل شغال اليوم: باك إند + فرانت إند + اختبارات",
            "لا دقة زائفة أبدًا: فترة ثقة ودرجة ثقة مع كل رقم"],
         note="قول كده: وعدي ثلاث حاجات: تقييم، تحقق، توقع — وكل واحدة بدليلها."),
    dict(k="المفهوم الخاطئ", h="سعر الإعلان ليس القيمة — والتقسيط يخفي الفائدة",
         b=["خطة 8 سنوات بمقدم 10% وخصم 18%: قيمتها الحالية 57.5% فقط من الاسمي",
            "خصومات الكاش في مصر 25% إلى أكثر من 50% تكشف الفائدة الخفية",
            "من يدرّب نموذجًا على الأسعار الاسمية يبالغ منهجيًا في تحت الإنشاء"],
         note="قول كده: أغلب النماذج بتتعلم الرقم الغلط بثقة. إحنا بننضف الرقم قبل ما نتعلمه."),
    dict(k="الحل", h="حزمة تدقيق مع كل تقدير، لا رقم يتيم",
         b=["القيمة السوقية والإيجارية + فترة ثقة 80% + درجة ثقة A–D",
            "8 مقارنات حقيقية بالمصدر والتاريخ + أهم العوامل SHAP بالعربية",
            "عند نقص الأدلة: توسيع معلن وخفض ثقة — لا رقم مخترع"],
         note="قول كده: الموظف ما بياخدش رقم، بياخد ملف دفاع كامل عن الرقم."),
    dict(k="الديمو الحي", h="ده البرنامج شغال فعلًا، مش Mockup",
         img="desktop.png",
         b=["شقة 150م² قاهرة جديدة = 7,092,992 ج.م، ثقة A، 8 مقارنات OR-Tools"],
         note="[ديمو] قول كده: دي واجهة حقيقية على خادم حقيقي، والرقم قدامكم بمقارناته."),
    dict(k="الآلية", h="بيانات حقيقية ← قيمة حالية ← نموذج ← مقارنات مثلى ← تفسير",
         b=["850 إعلانًا حقيقيًا CC-BY-4.0 بعد تنظيف موثق (150 مستبعدًا)",
            "إنسمبل LightGBM+HistGB+ExtraTrees + فيتشرز غنية + Conformal",
            "Google OR-Tools CP-SAT يختار المقارنات بشرط التنوع",
            "SHAP يشرح: الحي والمدينة والكمبوند أقوى العوامل"],
         note="قول كده: خمس خطوات، كل خطوة قابلة للمراجعة. مفيش صندوق أسود."),
    dict(k="الدقة بصدق", h="بنقارن ضد إعلانات حقيقية لم يرها النموذج — وننشر الخسارة",
         b=["Holdout عشوائي: MedAPE 15.4% (كان 23.7%)، داخل ±15%: 49.4%",
            "كمبوندات لم يرها النموذج: 23.6% — لا يحفظ، بل يتعلم",
            "مدينة محجوبة بالكامل: 36.1% — الموقع هو الإشارة الأقوى",
            "تقسيم زمني ضعيف (لقطة شهرين) — معلن، وخطته في المرحلة الثانية"],
         note="قول كده: اللي بيخفي أخطاءه بيخسر ثقة اللجنة. إحنا بننشر الأربعة، "
              "وبنقول الهدف ≤10% ببيانات معاملات وخصائص جغرافية."),
    dict(k="سعر المستقبل", h="سيناريوهات بمدى، لا وعود برقم واحد",
         img="forecast.png",
         b=["أساسي +12%/سنة: 7.09م ← 12.50م اسميًا بعد 5 سنوات، لكن 6.78م حقيقيًا",
            "النمو الاسمي من غير تضخم وهم — بنعرض القوة الشرائية دائمًا"],
         note="قول كده: المستقبل مش رقم، المستقبل ثلاث قصص باحتمالاتها. "
              "وكل قصة مربوطة بالتضخم والعملة والفائدة والعرض."),
    dict(k="عوامل مصر", h="ثمانية محركات ترفع قيمة العقار في مصر",
         b=["الموقع والبنية التحتية • التضخم وتكلفة البناء • سعر صرف الجنيه",
            "أسعار الفائدة • العرض والتسليمات • الطلب الديموغرافي",
            "التشطيب والجاهزية وسمعة المطور • العائد الإيجاري والسيولة"],
         note="قول كده: دي مش قائمة من كتاب، دي مرتبة بدليل SHAP من بياناتنا "
              "ومصادر سوق منشورة."),
    dict(k="المحفظة المثلى", h="OR-Tools يبني أفضل محفظة تحت ميزانيتك وقيودك",
         img="optimizer.png",
         b=["15 مليون ج.م ← 3 وحدات حقيقية، 740م²، حل أمثل مثبت رياضيًا",
            "حارس ضد الطُعم: استبعاد ما دون 50% من القيمة العادلة، سقف صعود 35%"],
         note="قول كده: دي قيمة مضافة للجهات: تصرف في أصول الدولة بأمثلية مثبتة، "
              "مش بانطباع."),
    dict(k="ليه نكسب", h="كل معيار تقييم عندنا له دليل شغال اليوم",
         b=["أثر 30%: قاعدة ضريبية أعدل ونزاعات أقل على 42 مليون وحدة",
            "ابتكار 20%: تطبيع نقدي للتقسيط + حزمة تدقيق + عدم يقين صادق",
            "فني 20%: Ensemble+OR-Tools+SHAP+Conformal، اختبارات 9/9",
            "تنفيذ 15%: تطبيق كامل بأمر تشغيل واحد، بيانات عامة مرخصة",
            "فريق/استدامة 15%: ترخيص حكومي + تحديث بيانات + تدريب لجان"],
         note="قول كده: مش بنوعد ببناء منتج، إحنا جايين بمنتج شغال وبنطلب تجربة ميدانية."),
    dict(k="الأثر القابل للقياس", h="KPIs نلتزم بها أمام اللجنة",
         b=["MedAPE ≤10% و70% داخل ±15% في المرحلة الثانية",
            "زمن التقدير: من أيام لجان إلى دقائق بحزمة تدقيق",
            "نسبة نزاعات أقل، وتوحيد تقدير بين المأموريات",
            "تغطية خريطة أسعار شهرية للمدن ذات الأدلة الكافية"],
         note="قول كده: أرقام قابلة للقياس والمحاسبة، مش شعارات."),
    dict(k="الخطة والطلب", h="ادّونا محافظة واحدة وجهة تجريبية — والباقي علينا",
         b=["30 يوم: بيانات معاملات وخصائص جغرافية وتكامل الرقم القومي للعقار",
            "60 يوم: تجربة ميدانية مع لجان تقييم ومعايرة فترات الثقة",
            "90 يوم: إطلاق API وخريطة أسعار شهرية وتدريب",
            "كل رقم له دليل. وكل دليل له مصدر. وكل مصدر له تاريخ."],
         note="قول كده: طلبنا صغير ومحدد وقابل للعكس. [pause] كل رقم له دليل. "
              "اسألوني أصعب سؤال."),
]

CSS = """
*{box-sizing:border-box}body{margin:0;font-family:system-ui,Tahoma,sans-serif;
background:#0b0b10;color:#f5f1e8;overflow:hidden}
.slide{position:absolute;inset:0;padding:56px 72px;display:none;flex-direction:column;
background:radial-gradient(900px 500px at 85% -10%,#2a2110,#0b0b10)}
.slide.on{display:flex}.k{color:#e8c766;font-weight:800;letter-spacing:.5px}
h1{font-size:44px;line-height:1.35;margin:14px 0 22px;max-width:1050px}
li{font-size:24px;line-height:1.75;margin:10px 0;max-width:1000px}
img.shot{max-width:100%;max-height:62vh;object-fit:contain;border:1px solid #c9a227;
border-radius:14px;margin:8px auto}
.nav{position:fixed;bottom:18px;left:22px;display:flex;gap:10px;z-index:9}
button{background:#1b1b26;color:#e8c766;border:1px solid #c9a227;border-radius:10px;
padding:10px 18px;font-size:16px;cursor:pointer}
#notes{position:fixed;inset:auto 0 0 0;background:#15151df2;border-top:2px solid #c9a227;
padding:18px 28px;font-size:19px;line-height:1.8;display:none;z-index:10}
#bar{position:fixed;top:0;right:0;height:5px;background:#e8c766;z-index:9}
#num{position:fixed;bottom:22px;right:26px;color:#a7a29a}
@media(max-width:700px){.slide{padding:28px 20px}h1{font-size:29px}li{font-size:18px}}
"""


def build_html():
    sections = []
    for i, s in enumerate(SLIDES):
        img = f'<img class="shot" src="{b64(s["img"])}">' if "img" in s else ""
        lis = "".join(f"<li>{html.escape(x)}</li>" for x in s["b"])
        sections.append(
            f'<section class="slide" data-note="{html.escape(s["note"], quote=True)}">'
            f'<div class="k">{s["k"]} • قيمة QIMA</div><h1>{html.escape(s["h"])}</h1>'
            f'{img}<ul>{lis}</ul></section>')
    doc = f"""<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>قيمة QIMA — عرض هاكاثون ITIDA Impact 2026</title><style>{CSS}</style></head>
<body><div id="bar"></div>{''.join(sections)}
<div class="nav"><button onclick="move(1)">التالي ◀</button>
<button onclick="move(-1)">▶ السابق</button>
<button onclick="toggleNotes()">السكريبت (N)</button></div>
<div id="num"></div><div id="notes"></div>
<script>
let i=0;const S=[...document.querySelectorAll('.slide')];
function show(){{S.forEach((s,j)=>s.classList.toggle('on',j===i));
document.getElementById('num').textContent=(i+1)+' / '+S.length;
document.getElementById('bar').style.width=((i+1)/S.length*100)+'%';
document.getElementById('notes').textContent=S[i].dataset.note;}}
function move(d){{i=Math.min(S.length-1,Math.max(0,i+d));show();}}
function toggleNotes(){{const n=document.getElementById('notes');
n.style.display=n.style.display==='block'?'none':'block';}}
addEventListener('keydown',e=>{{if(e.key==='ArrowLeft'||e.key===' ')move(1);
if(e.key==='ArrowRight')move(-1);if(e.key.toLowerCase()==='n')toggleNotes();}});
show();
</script></body></html>"""
    out = TRACK / "QIMA_Presentation.html"
    out.write_text(doc, encoding="utf-8")
    return out


def build_pptx():
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.util import Inches, Pt
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.33), Inches(7.5)
    bg, gold, txt, mut = (RGBColor(0x0B, 0x0B, 0x10), RGBColor(0xE8, 0xC7, 0x66),
                          RGBColor(0xF5, 0xF1, 0xE8), RGBColor(0xA7, 0xA2, 0x9A))
    for s in SLIDES:
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        fill = slide.background.fill
        fill.solid(); fill.fore_color.rgb = bg

        def box(x, y, w, h, text, size, color, bold=False):
            tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
            tf = tb.text_frame; tf.word_wrap = True
            p = tf.paragraphs[0]; p.text = text
            p.font.size, p.font.bold, p.font.color.rgb = Pt(size), bold, color
            return tb
        box(0.6, 0.35, 12, 0.5, f'{s["k"]} • قيمة QIMA', 16, gold, True)
        box(0.6, 0.85, 12.1, 1.5, s["h"], 34, txt, True)
        y = 2.35
        if "img" in s:
            slide.shapes.add_picture(str(SHOTS / s["img"]), Inches(2.4),
                                     Inches(2.25), height=Inches(4.15))
            y = 6.55
        for line in s["b"]:
            box(0.8, y, 11.7, 0.75, "• " + line, 19 if "img" in s else 22, txt)
            y += 0.62 if "img" in s else 0.85
        slide.notes_slide.notes_text_frame.text = s["note"]
    out = TRACK / "QIMA_Presentation.pptx"
    prs.save(out)
    return out


if __name__ == "__main__":
    for f in (build_html(), build_pptx()):
        print(f.name, round(f.stat().st_size / 1e6, 2), "MB")
