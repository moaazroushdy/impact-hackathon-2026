# Concept Note — RE-01 (ready to paste; trim to field limits)

## العربية
**العنوان:** قيمة QIMA — تقييم عقاري استرشادي بالأدلة للجهات الحكومية
**المشكلة:** جهات مثل مصلحة الضرائب العقارية ومصلحة الضرائب تحتاج قيمة سوقية وإيجارية
استرشادية سريعة وقابلة للدفاع عنها، بينما التقييم الحالي يدوي وبطيء وجداول المناطق
قديمة، وأسعار الإعلانات مضللة لأن أسعار التقسيط الاسمية أعلى بكثير من قيمتها الحالية.
**الحل:** نظام ذكاء اصطناعي يقدّر القيمة السوقية والإيجارية لكل أنواع العقارات
(سكني/تجاري/إداري/صناعي/فندقي/أراضٍ) من بيانات عامة، مع تحويل أسعار التقسيط إلى قيمة
حالية، وعرض المقارنات والعوامل المؤثرة والمصدر والتاريخ ودرجة الثقة، وخريطة أسعار
للمناطق المتجانسة (متوسط ج.م/م² حسب الاستخدام)، وواجهة عربية وواجهات برمجية API
وتطبيق ميداني يعمل دون اتصال. عند نقص المقارنات يوسّع النظام نطاق البحث ويُظهر ذلك
مع خفض درجة الثقة بدل إعطاء رقم زائف الدقة.
**الابتكار:** «كل رقم له دليل» — حزمة تدقيق لكل تقدير وفق إرشادات معايير التقييم
المصرية (قرار الهيئة العامة للرقابة المالية 191/2026)، وتطبيع نقدي لأسعار التقسيط،
ومناطق متجانسة بسلوك السعر لا بالحدود الإدارية فقط، وعدم يقين صادق بفواصل ثقة معايرة.
**الأثر:** عدالة ضريبية أكبر، نزاعات أقل، قرارات أسرع بشأن أصول الدولة، وتوحيد التقدير
بين المأموريات. **الجدوى:** بيانات عامة فقط (بوابات عقارية باحترام الشروط، OpenStreetMap،
الجهاز المركزي للإحصاء، مزادات المدن الجديدة)، ومكونات مفتوحة المصدر مجرّبة
(LightGBM/SHAP/PostGIS)، ونموذج أولي عامل اليوم، ونطاق MVP لأربعة أسابيع في المرحلة الثانية.
**الفريق المطلوب:** مهندس بيانات، مهندس تعلم آلي/جغرافي، مطور واجهات عربية، خبير تقييم
عقاري، ومسؤول منتج/تعاقد حكومي.

## English
**Title:** QIMA (قيمة) — Evidence-First Indicative Valuation for Government Entities
**Problem:** Entities such as the Real Estate Tax Authority and ETA need fast, defensible
indicative market and rental values; today's manual committees and stale zone tables are
slow and inconsistent, and advertised prices mislead because nominal installment prices
far exceed their present value.
**Solution:** An AI system estimating market + rental value for all property types
(residential/commercial/admin/industrial/hotel/land) from public data — converting
installment prices to present value, showing comparables, value factors, source+date
and a confidence grade, publishing a homogeneous-zone price map (avg EGP/m2 by use),
with Arabic-first UI, APIs, and an offline field app. When comparables are thin it
widens the search and visibly downgrades confidence instead of faking precision.
**Innovation:** "Every number ships with its evidence" — an audit pack per estimate
aligned with Egyptian valuation standards guidance (FRA Decision 191/2026), cash-
equivalent normalisation, price-behaviour homogeneous zones, calibrated uncertainty.
**Impact:** Fairer tax base, fewer disputes, faster state-asset decisions, consistent
values across offices. **Feasibility:** Public data only (listings respecting ToS,
OpenStreetMap, CAPMAS, new-city auctions), proven open-source stack
(LightGBM/SHAP/PostGIS), a working prototype today, and a scoped 4-week Phase-2 MVP.
**Team needs:** Data engineer, ML/geospatial engineer, Arabic-UI developer, valuation
expert, product/government-contracting lead.
