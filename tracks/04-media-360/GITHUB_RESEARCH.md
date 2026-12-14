# GITHUB_RESEARCH — verified 2026-12-14 via GitHub API (`data/github_snapshot.json`)
| Repo | Stars | License | Last push | Role in RASD-360 |
|---|---:|---|---|---|
| huggingface/transformers | 169,810 | Apache-2.0 | 2026-12-14 | Model serving/fine-tune |
| openai/whisper | 114,697 | MIT | 2026-08-31 | TV/video transcripts |
| explosion/spaCy | 34,145 | MIT | 2026-12-09 | Pipelines (EN) |
| SYSTRAN/faster-whisper | 27,495 | MIT | 2026-11-25 | Fast ASR production |
| facebookresearch/fastText | 26,489 | MIT | 2024-03-22 | Cheap baseline classifier |
| UKPLab/sentence-transformers | 19,378 | Apache-2.0 | 2026-12-11 | Claim↔statement semantic match |
| opensearch-project/OpenSearch | 14,147 | Apache-2.0 | 2026-12-13 | Search/dashboards |
| miniflux/v2 | 10,035 | Apache-2.0 | 2026-12-13 | RSS ingestion pattern |
| aub-mind/arabert | 744 | none stated ⚠ | 2022-10-17 | Compare only; license risk |
| CAMeL-Lab/camel_tools | 603 | MIT | 2026-10-14 | **Core: normalization, dialect ID, sentiment** |
| UBC-NLP/marbert | 121 | none stated ⚠ | 2021-09-02 | Dialect tweets; license risk |
| CAMeL-Lab/CAMeLBERT | 60 | MIT (models Apache-2.0 on HF) | 2024-06-21 | **CAMeLBERT-DA/Mix fine-tune = production sentiment** |
| mahmoudnabil/ASTD | 44 | GPL-2.0 | 2015-08-07 | Egyptian gold data (aggregate use) |
| iabufarha/ArSarcasm-v2 | 13 | MIT | 2022-01-26 | Sarcasm/dialect gold eval |
**Decision:** permissive stack only (MIT/Apache): CAMeL Tools + CAMeLBERT-DA (HF Apache-2.0) + faster-whisper + Miniflux-pattern RSS + OpenSearch + sentence-transformers. AraBERT/MARBERT excluded from production until license clarified — steelman: strong dialect results, but unlicensed = procurement risk for government.
