# QC — QIMA v2 (skills applied explicitly, 2026-12-14)
Skills: find-skills gate (local legendary-presentations + interactive-presentation
found in router/custom-skills → read fully → executed through them; no external
skill search needed, Step 1 hit) · legendary-presentations v4 · interactive-presentation.

## Legendary-presentations gates (§7)
| # | Gate | Result | Evidence |
|---|---|---|---|
|1|Outcome+throughline+Big Idea|PASS|concept-note: defensible indicative value; throughline «كل رقم له دليل»|
|2|Hook/stakes/promise first 3 slides|PASS|Slide1 دخلة جامدة (same flat, 40% apart), no title/agenda first; pause scripted|
|3|Sparkline oscillation, 1 S.T.A.R., New Bliss|PASS|What-Is↔What-Could-Be; S.T.A.R.=PV chaos sliders slide7; close returns to flat|
|4|Headline=takeaway, headline-only story|PASS|12 headlines in overview (G) read as story|
|5|SUCCESs|PASS|Concrete real numbers, credible honest MedAPE, emotional dispute scene|
|6|One idea/slide, ma, back-of-room type|PASS|clamp 30–58px headlines, one visual per slide|
|7|One metaphor mapped + limits|PASS|«حكم محكمة مسبَّب» audit pack; limits in modals|
|8|Complex in layers, misconception-first|PASS|list≠value misconception → contradiction → prediction vote slide4 → reveal slide5|
|9|Honesty: sourced numbers, rival steelmanned|PASS|every number sourced/dated; generic AVM + AGPL cautions stated|
|10|Specific ask + recap + memorable line|PASS|pilot entity+1 governorate; «كل رقم له دليل» <12 words|
|11|Timing fits|PASS|script 0:00–11:00 + Q&A, ~55s/slide w/ spare|
|12|Opening/closing scripted, backup|PASS|full Arabic script in N notes; modals = Q&A backup|
|13|Callback + objection armor|PASS|closing flat callback; hardest Qs in modals/SUBMISSION|
|14|Attention: open loop, re-hooks|PASS|vote loop slide4→5; interaction slides 4,7|
|15|§8 concept order|PASS|PV concept: belief→contradiction→predict→example→mechanism→name|

## Interactive-presentation QC
| Check | Result | Evidence |
|---|---|---|
|Single self-contained HTML, 0 external deps|PASS|18,896 bytes; node check: external refs = 0|
|JS syntax / console errors|PASS (static)|`new Function` parse OK; no browser binary on VM → live console NOT run, stated honestly|
|Dual theme --k (D)|PASS|color-mix interpolation, toggle + key|
|Presenter: N script, G overview, arrows/space play, L laser, A ink, C clear, F fullscreen, P focus|PASS|all wired in code|
|Chaos what-if|PASS|PV sliders years/down/rate live|
|Persona lens|PASS|judge/official/engineer takeaway per slide|
|Click-to-inspect modals|PASS|15 inspectable cards w/ evidence|
|Mobile 390×844 / desktop 1440×900|PARTIAL|responsive CSS + @media ≤480px + clamp type by construction; **no screenshot possible (no Chromium/Firefox on VM)** — verify visually before presenting|
|RTL Arabic ligatures|PASS|dir=rtl, no letter-splitting, numbers LTR in bars|
|Reduced motion|PASS|prefers-reduced-motion block|

## Prototype / data QC
| Check | Result | Evidence |
|---|---|---|
|Demo runs on real data|PASS|850 usable; run-output-real.txt|
|Tests|PASS|`test_qima_real.py` → ALL TESTS PASS (PV, grade A→D widening, price map)|
|No invented numbers|PASS|DATA_CARD sources/licenses/dates; OSM/WorldBank timeouts declared, not filled|
|Synthetic labelled/minimized|PASS|old qima.py labelled SYNTHETIC, not used in v2 claims|
|Screenshots|FAIL/BLOCKED|no browser binary on VM; screenshots/ empty — capture report_real.html + presentation on laptop|
