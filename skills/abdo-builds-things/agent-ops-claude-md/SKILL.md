---
name: agent-ops-claude-md
description: Run AI agents with a permanent rules file, sub-agents matched to task difficulty, and a second-brain index of tools/permissions, so quality stays constant and token cost drops. Use for any recurring agent workflow.
---

# Agent Ops — قوانين دائمة ووكلاء فرعيون

## المكونات
1. **ملف قوانين دائم (CLAUDE.md/AGENTS.md)** يُقرأ أول كل جلسة: أسلوب العمل، بوابات الجودة، ما لا يُفعل أبدًا، وأين توجد الأشياء. بلا ملف، كل جلسة تبدأ من الصفر وتعيد أخطاء الأمس.
2. **مدير + وكلاء فرعيون حسب الصعوبة:** النموذج الأقوى مدير مشروع يطلق وكلاء بمستوى أرخص/أقوى حسب صعوبة المهمة، بدل حرق التوكنز كلها بالموديل الأغلى في مهام بسيطة.
3. **دماغ ثانٍ مفهرس:** مشروع واحد يجمع معلوماتك وصلاحيات كل أداة وروابطها، فيعرف الوكيل أين يبحث بدل التخمين.
4. **تقسيم عمل بمهارة كل أداة:** مثال معلن: وكيل البرمجة يبني قاعدة البيانات والمنطق، وأداة التصميم تبني الواجهة لأنها أشطر في واجهات الموبايل. لا تطلب كل شيء من أداة واحدة.
5. **راقب الوكيل وهو يعمل** خاصة في البداية؛ الصلاحيات الممنوحة قد تُرفض أحيانًا بفلاتر سلامة حتى بعد منحها، والمراقبة المبكرة تمنع انحرافًا مكلفًا.
6. **احفظ كل اتفاق كمهارة:** بعد أي مشروع، اكتب الأسلوب والأخطاء المصححة في Skill تُقرأ قبل المشروع التالي. الوقت المستثمر أول مرة يعود ساعة بدل أربع في المرات التالية (أرقام معلنة).
7. **العربية مسؤوليتك:** اقرأ النصوص بنفسك (اتجاه RTL، صلاحيات من يرى/يعدّل، أسماء) قبل الاعتماد؛ الأدوات تخطئ في العربية بصمت.

<!-- hook-taxonomy-mandatory:v1 -->
## Hooks Mandatory (owner order 2026-12-20)
Every video/output here MUST pass the hook gate
(`skills/hook-taxonomy-mandatory/SKILL.md`, 36 hook types:
anticipation, fake-out, danger, curiosity gap, incomplete list,
process-first, before/after, impossible number, villain, confession,
wrong-answer, countdown, comparison, shock, question, pattern
interrupt, audio/text hooks, and more). No script/render without
declared hook: types, source scene, Frame 0, 0-4 word text, first
line, first sound, open question, stakes, partial/full payoff times.
STORY LAW: open at the MOST EXCITING scene (cold open / in medias
res), withhold its outcome, then rewind/continue and return to that
scene for payoff; never setup/greeting/logo/title/definition first.
Muted 2s: topic+stakes+question. Hill-climb 5-8 hook TYPES -> beam 3
-> blind pairwise; partial payoff ~25%, re-hook 40-60%, full payoff +
callback. Adaptation here: impossible-number/question opening toward the estimate, uncertainty shown. Truth/Arabic veto;
measure VVSA/stayed + APV/completion, predicted vs realised logged.
Evidence: Sam Foundation reel anticipation/fake-out/danger (creator
claim, lead-magnet engagement, not proof); no hook guarantees virality.
