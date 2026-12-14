# DATA_CARD — MIZAN corpus (retrieved 2026-12-14)

## What is real here (not invented)
- `raw/` — 6 official PDFs downloaded from eta.gov.eg (HTTP 200, 14 Dec 2026), 2.87 MB total.
- `text/` — pdftotext extraction, NFKC-normalised (Arabic presentation forms fixed). MoF Decision
  450/2026 is a scanned PDF: text layer empty (4 bytes) — flagged, needs OCR (Tesseract `ara`) in Phase 2;
  its content is cited only via labelled tier-3 summary, never quoted as official text.
- `corpus.jsonl` — 35 curated chunks (14 tier-1 official text, 5 tier-2 ETA announcements,
  16 tier-3 professional summaries explicitly labelled «تحقق من النص الرسمي»). Each chunk: law,
  article, effective date, expiry, status, source URL, retrieved date, content hash.
- `deadlines.json` — 5 dated obligations/windows for the deadline engine.

## Official PDFs (source of truth)
| File | Bytes | SHA-256 (first 16) | Source URL | Gazette |
|---|---|---|---|---|
| law_no.6.of_.2025.pdf | 141,233 | d3d0ea5952246763 | https://www.eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf | 6 bis (F), 12 Feb 2025 |
| law_no.7.of_.2025.pdf | 131,050 | 9086c5237d50a1fa | https://eta.gov.eg/sites/default/files/2025-02/law_no.7.of_.2025.pdf | 6 bis (F), 12 Feb 2025 |
| law.no_.151.of_.2026.pdf | 130,045 | 08b56d57625bdcca | https://eta.gov.eg/sites/default/files/2026-08/law.no_.151.of_.2026.pdf | 30 bis (A), 28 Jul 2026 |
| law.no_.152.of_.2026.pdf | 99,095 | 259c037657ff841d | https://eta.gov.eg/sites/default/files/2026-08/law.no_.152.of_.2026.pdf | 30 bis (A), 28 Jul 2026 |
| mof.qarar_.no_.450.of_.2026.pdf | 2,112,884 | 4758dd6b4a96d495 | https://eta.gov.eg/sites/default/files/2026-08/mof.qarar_.no_.450.of_.2026.pdf | MoF Decision 450/2026 |
| law.no_.149.150.151.of_.2026.retractation.pdf | 251,475 | adc98f6a621ed3ec | https://eta.gov.eg/sites/default/files/2026-08/law.no_.149.150.151.of_.2026.retractation.pdf | 32 bis, 8 Aug 2026 (correction) |

## Corrections vs previous version (verified in official text)
1. **Law 6/2025 effective 1 Mar 2025**, not 13 Feb: Art.16 «يُعمل به اعتبارًا من أول الشهر التالي
   لتاريخ نشره», published 12 Feb 2025. Law 7/2025 effective 13 Feb 2025 (day after publication).
2. **Law 5/2025 last day 12 Aug 2025** (ETA: «الثلاثاء 12 أغسطس 2025 الفرصة الأخيرة»), status EXPIRED.
3. Simplified-regime joining stays open anytime; only the retroactive amnesty needed registration by 12 Aug 2025.
4. Decision 420/2025 forms are (1/10) apply, (1/11) withdraw, (20) annual return — not «10/1».
5. 2026 package = Laws 148–154 in Gazette 30 bis (A) 28 Jul 2026, effective 29 Jul 2026;
   Law 155 effective 3 Aug 2026 (tier-3). Official correction (استدراك) 8 Aug 2026 touches 149/150/151 —
   corpus must ingest corrections, not just laws. Several provisions await executive regulations
   (not all issued by Oct 2026) — chunks say so.

## Licence / terms
Egyptian laws and Official Gazette texts are official public documents; ETA publishes them for public
access. We store copies for research/demo with source attribution and hashes; no claim of ownership.
Tier-3 professional summaries (NPI Egypt, Lex Council, ECPA) are paraphrased facts with links, not
reproduced articles. Before any commercial/government deployment: confirm ETA reuse terms and replace
tier-3 chunks with official texts (Laws 5, 148, 149, 150, 153, 154, 155 PDFs + Decision 420/2025).

## Known gaps (honest)
- No official PDF yet for Laws 5/2025, 148–150, 153–155/2026, Decision 420/2025 (tier-2/3 only).
- Decision 450/2026 needs Arabic OCR. Correction PDF text layer is near-empty (scanned) — same.
- No ETA call-centre transcripts / FAQ logs (would need ETA partnership) — frequent-question dashboard
  is designed, not populated with real citizen data. We do not fabricate usage statistics.
