# MED-04 Media 360 — Research: OSS + Lawful Data Sources
*ITIDA Impact Hackathon 2026 · Ministry of Finance (MoF) · Checked Dec 2026; stars are snapshots — re-verify before citing in finals.*

## 1. The accuracy problem we must solve (why generic tools lose)
Generic social-listening tools are trained mostly on English/MSA and fail on Egyptian dialect in predictable ways:
- **Negation & sarcasm:** «مش وحش» (not bad = positive), «برافو، الأسعار ولّعت» (sarcastic praise), «ربنا يستر» (anxiety, not neutral).
- **Dialect lexicon:** «غالي قوي، مش قادر، زهقنا، على قدّنا، كده كتير» carry sentiment no MSA lexicon sees.
- **Topic ambiguity:** «الضريبة» vs «الرسوم» vs «الجمارك» vs «الدين» need a MoF-specific taxonomy, not generic keywords.
- **No ground truth:** a sentiment % without *evidence words*, source link, and comparison to the official statement is unactionable for a minister's office.
→ Our wedge: **Egyptian-dialect-first models + evidence for every label + rumor-vs-official matching + human review queue.** Accuracy is measured on a labelled Egyptian gold set, not claimed.

## 2. Open-source building blocks (real, reusable)

### Arabic NLP / sentiment
| Project | URL | Stars* | License | Reuse in RASD-360 |
|---|---|---|---|---|
| CAMeL Tools (NYU Abu Dhabi) | https://github.com/CAMeL-Lab/camel_tools | ~600 | MIT (data pkgs separate terms) | Normalization, morphology, dialect ID, NER, baseline sentiment; preprocessing layer |
| CAMeLBERT sentiment models | https://huggingface.co/CAMeL-Lab/bert-base-arabic-camelbert-mix-sentiment | — (HF downloads 100K+) | Apache-2.0 | Fine-tune base for pos/neg/neu; dialect (DA) + mix variants exist |
| MARBERT / ARBERT (UBC-NLP) | https://github.com/UBC-NLP/marbert | ~400 | Research release — **verify commercial terms** | MARBERT pre-trained on Arabic Twitter (dialect+MSA, 15.6B tokens) — best dialect starting point; fine-tune + check licence before production |
| AraBERT (AUB MIND) | https://github.com/aub-mind/arabert | ~900 | Verify (HF model card) | MSA/news sentiment + topic classification for press coverage |
| Farasa (QCRI) | https://github.com/qcri/Farasa | ~150 | Verify | Segmentation/POS for formal news text (optional) |
| BERTopic | https://github.com/MaartenGr/BERTopic | ~7k | MIT | Emerging-topic discovery beyond fixed taxonomy (rising topics) |
| spaCy | https://github.com/explosion/spaCy | ~31k | MIT | Pipelines, entity extraction scaffolding |

### Ingestion / listening / aggregation
| Project | URL | Stars* | License | Reuse |
|---|---|---|---|---|
| Miniflux | https://github.com/miniflux/v2 | ~10,033 | Apache-2.0 | Self-hosted RSS/Atom/JSON-Feed engine (Go+Postgres) for news sites — permissive licence, ideal for government hosting |
| FreshRSS | https://github.com/FreshRSS/FreshRSS | ~16,774 | AGPL-3.0 | Multi-user mentions inbox; AGPL obligations if modified/distributed — prefer Miniflux |
| RSSHub | https://github.com/DIYgod/RSSHub | ~47,667 | AGPL-3.0 | Turns sites/channels (incl. YouTube channels) into feeds — use only where source ToS allows |
| Huginn | https://github.com/huginn/huginn | ~46k | MIT | Watch pages/feeds, trigger alerts/digests — early-warning glue |
| changedetection.io | https://github.com/dgtlmoon/changedetection.io | ~21k | Apache-2.0 | Detect changes on official statement pages (ground-truth watcher) |
| Trafilatura | https://github.com/adbar/trafilatura | ~5k | Apache-2.0 | Clean article text extraction from news pages (respect robots/ToS) |

### Speech / video (MVP = transcript analysis)
| Project | URL | Stars* | License | Reuse |
|---|---|---|---|---|
| Whisper (OpenAI) | https://github.com/openai/whisper | ~75k | MIT | Arabic ASR for TV/YouTube transcripts where captions absent |
| faster-whisper | https://github.com/SYSTRAN/faster-whisper | ~15k | MIT | 4× faster inference, CPU-viable for MVP |
| yt-dlp | https://github.com/yt-dlp/yt-dlp | ~100k+ | Unlicense (code) | **Caution:** downloading may violate platform ToS — use only for content MoF owns / licensed / permitted; prefer official APIs + captions |

### Platform / dashboard
| Project | URL | Stars* | License | Reuse |
|---|---|---|---|---|
| OpenSearch | https://github.com/opensearch-project/OpenSearch | ~10k | Apache-2.0 | Arabic full-text search/filter (topic/source/date/medium), aggregations for topic share |
| Grafana | https://github.com/grafana/grafana | ~65k | AGPL-3.0 | Ops dashboards/alerts (internal use; AGPL noted) — or build custom UI |
| Apache Superset | https://github.com/apache/superset | ~62k | Apache-2.0 | Analyst BI over the mention warehouse |

\* Stars checked Dec 2026 via search snapshots (Miniflux 10,033; FreshRSS 16,774; RSSHub 47,667; CAMeL ~600). Others approximate — re-verify live before finals. **Licence rule:** permissive (MIT/Apache) by default for a government deliverable; AGPL components isolated/unmodified or replaced; MARBERT/AraBERT model terms verified in writing before production use.

## 3. Lawful data sources (real, not only synthetic)
| Source | Access route | Legality notes |
|---|---|---|
| MoF official statements/press releases (mof.gov.eg) + affiliates (Tax Authority, Customs, etc.) | Public website / RSS if offered; changedetection watcher | Ground truth corpus; public official content; attribute + link |
| Egyptian news sites (Youm7, Al-Ahram, Al-Masry Al-Youm, Cairo24, etc.) | Published RSS feeds; licensed news APIs/aggregators for full text | RSS headlines/snippets per feed terms; full-text scraping only with permission/licence; respect robots.txt + copyright — store snippet + link, not republish |
| YouTube | **YouTube Data API v3** (search, channels, comments, captions where available) | Official API + quota; captions/transcripts per API terms; no scraping/downloading contrary to ToS |
| Facebook / Instagram | Meta Graph API for Pages/accounts MoF owns or is granted; Meta Content Library for qualified researchers | No scraping of private data; public Page content via API/permissions only; influencer content only where API/permission allows |
| X | X API (paid tiers) | Official API only; respect rate limits + redistribution rules |
| TikTok | TikTok Research API (qualified access) / official embeds | Apply for research access; otherwise manual lawful examples + owned account data |
| TV channels | Licensed media-monitoring feeds, channel YouTube uploads + captions, Whisper on licensed recordings | Broadcast content is copyrighted — licence or use publicly posted clips/captions |
| Influencers | Public posts via platform APIs above | Public figures' public posts; no private accounts, no circumvention |
| Google News RSS / GDELT | News RSS queries; GDELT Project (gdeltproject.org) free global news index | GDELT is a strong lawful backfill/benchmark source for press coverage volume/tone |

**Legality principles:** official APIs first; no login-wall circumvention; no private/personal data harvesting; store minimum necessary (snippet, link, date, source); human review before any public claim of "rumor"; Egypt PDPL (Law 151/2020) awareness for any personal data in comments — aggregate/anonymize in reports; platform policies respected in live final as the track requires.

## 4. Evaluation data plan (real examples)
1. **Gold set:** 1,500–3,000 real lawful items (news RSS + YouTube comments via API + public posts) labelled by 2 Egyptian annotators (topic, sentiment, complaint/suggestion, rumor-candidate), adjudicated; report inter-annotator agreement (Cohen's κ target ≥0.7).
2. **Benchmarks:** CAMeLBERT-mix vs MARBERT fine-tune vs lexicon baseline — macro-F1 per class, dialect slice reported separately.
3. **Rumor test set:** past public claims vs archived official statements (discrepancy = numeric/entity mismatch), precision@review-queue measured — system flags, humans decide.
