# MED-04 — RASD-360 «رصد ٣٦٠» | Media 360 for the Ministry of Finance
**Tagline:** بيسمع الشارع بالمصري… قبل ما الشائعة تكبّر. *(It hears the street in Egyptian — before the rumor grows.)*
**One line:** An Egyptian-dialect-first media radar that monitors press, TV transcripts, influencers and social platforms about MoF + affiliates, shows the *evidence* behind every sentiment/topic label, checks claims against official statements, and warns the media office early — with humans deciding, always.

## Users (multi-level permissions)
| Role | Sees | Can do |
|---|---|---|
| Minister's media office | Executive brief, alerts, topic share | Approve responses, escalate |
| Spokesperson / media dept | Rumor review queue, claim-vs-official diffs | Verify, draft correction, publish decision |
| Social unit | Live stream, complaints/suggestions inbox | Tag, reply (via official channels), annotate → retraining data |
| Analyst / admin | Full search, sources, models, audit log | Configure taxonomy/sources, export reports |
RBAC + audit trail on every flag/decision; Arabic-first UI with EN toggle (RTL/LTR).

## Architecture
```
SOURCES (lawful only)                INGESTION                 INTELLIGENCE                    DELIVERY
News RSS ──────────────┐   Miniflux/RSSHub-style pollers   ┌─ Normalize (CAMeL Tools)        Dashboard (search/filter
YouTube Data API ──────┤   + API connectors + dedup/       ├─ Dialect ID + sentiment          topic/source/date/medium,
Meta Graph (owned/     ├──▶ language ID + snippet+link ──▶ │  (MARBERT/CAMeLBERT fine-tune    source+link+date, AR/EN)
 granted Pages)        │   store (Postgres/OpenSearch)     │  + lexicon evidence layer)       Executive brief (daily/
X API / TikTok Research┤                                   ├─ Topic taxonomy (debt, taxes,    weekly, PDF/WhatsApp-ready)
TV captions/Whisper ───┤   Official statements corpus ────▶│  customs, minister, subsidies,   Early-warning alerts
 (licensed)            │   (MoF + affiliates, versioned)   │  wages, inflation, services…)    (spike/negativity/complaints)
Influencers (public) ──┘                                   ├─ Claim extraction → match vs    Rumor review queue
                                                           │  official (numbers/entities/     Complaints & suggestions
                                                           │  negation) → discrepancy flag   inbox (routed by entity)
                                                           ├─ Spike detection (volume +
                                                           │  negativity z-score vs baseline)
                                                           └─ Complaint/suggestion mining
```
- **Sentiment with basis:** every label ships evidence words/phrases highlighted in the text + model confidence + dialect tag. Low-confidence → human queue, never silently counted.
- **Rumor-vs-official:** extract checkable claims (numbers, rates, dates, decisions), retrieve nearest official statement, diff them (e.g. claim «ضريبة ٣٠٪» vs official «١٤٪»), flag *discrepancy needing review* — the system never declares "false" alone.
- **Early warning:** per-topic volume + negative-share anomaly vs rolling baseline (z-score + absolute floor to avoid noise), rising-topic detection (BERTopic clusters), complaint-rate spikes → alert with top sources/links within minutes.
- **Topic share:** debt / taxes / customs / minister statements / subsidies / wages / services… share-of-voice by medium, source, sentiment; trend vs previous period.
- **Comments mining:** complaints & suggestions extracted, clustered by issue (e.g. «منظومة الفاتورة الإلكترونية بتقع»), routed to the owning affiliate, counted — turning comments into a service-improvement list.
- **Briefs:** auto-drafted morning brief (top topics, sentiment shift, rumor queue, top complaints, notable influencer/TV mentions) — human-approved before circulation.

## MVP (Phase 2: 10 Jan – 4 Feb 2027)
Weeks 1–2: lawful connectors (news RSS + YouTube API + official corpus), gold-set labelling sprint, sentiment/topic fine-tune + lexicon evidence layer. Week 3: claim matching, spike alerts, dashboard search/filter, RBAC. Week 4: real-data evaluation, hardening, 5-min video + tech report.
**MVP scope honesty:** video = transcript/caption analysis (visual analysis later, per track); Facebook/TikTok via official/research access or owned accounts — coverage matrix shown transparently, no scraping promises.

## Demo script (5 min)
1. (0:00) Hook: a rumor post spreads at 2am — «الضريبة هتبقى ٣٠٪». 2. (0:40) RASD-360 alert fires: taxes volume +240%, negative spike, top 3 sources with links. 3. (1:30) Open the item: sentiment negative, evidence words highlighted («غالي قوي، مش قادرين»), topic=taxes, dialect=Egyptian. 4. (2:20) Claim-vs-official diff: claim 30% vs official statement 14% (linked, dated) → flagged for spokesperson review. 5. (3:10) Topic-share + complaints inbox: top complaint cluster this week. 6. (4:00) Morning brief generated; minister-office view vs social-unit view (permissions). 7. (4:40) Accuracy card: gold-set macro-F1, dialect slice, κ — measured on real lawful examples.

## KPIs
Sentiment macro-F1 ≥0.80 on Egyptian gold set (dialect slice reported); topic F1 ≥0.85; rumor-flag precision@queue ≥0.7 (human-confirmed); alert latency <15 min from spike threshold; coverage: ≥30 news sources + YouTube + owned social; brief production time −80% vs manual; complaint clusters routed same-day ≥90%.

## Risks & mitigations
Platform API access delays → RSS/YouTube/GDELT core works day one, coverage matrix honest. Dialect sarcasm → evidence layer + low-confidence human queue + annotator feedback loop. False rumor flags → flag-for-review language only, precision measured, spokesperson decides. Licence traps (AGPL/model terms) → permissive-first stack, written verification. Personal data → aggregation/anonymization, PDPL-aware retention. Alert fatigue → dual thresholds (relative + absolute), per-role digests.

## Contract / delivery model
Phase 1: this concept + presentation. Phase 2: MVP + 5-min video + tech report (10 Jan–4 Feb 2027). Post-hackathon: pilot with media office (one affiliate first), success criteria = KPIs above, then scale sources/roles; on-prem/government-cloud hosting option (self-hosted OSS stack), training for media/social units, model retraining cadence with annotator loop. Pricing principle: pilot fixed-scope, then per-source/per-seat support — no per-mention surprises.

## Why it wins vs generic listening tools
Generic tools count mentions; RASD-360 *understands Egyptian*, proves each label with evidence, checks claims against MoF's own statements, and routes complaints to owners. The prior-tools accuracy complaint is answered with a measured gold set, dialect-sliced metrics, and a human-in-the-loop design a minister's office can trust in public.
**Eval mapping:** Impact 30 → faster rumor response + complaint-driven service fixes. Innovation 20 → dialect evidence + claim-vs-official diff. Technical 20 → fine-tuned Arabic models + anomaly detection + RBAC dashboard. Feasibility 15 → lawful APIs/RSS day one, OSS permissive stack, transcript-first video. Team 15 → NLP + media-ops + product roles (fill in team slide).
