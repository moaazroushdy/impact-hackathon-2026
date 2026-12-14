#!/usr/bin/env python3
"""RASD-360 prototype — MED-04 Media 360 (ITIDA Impact Hackathon 2026).
Python stdlib only. Synthetic labelled corpus + optional real RSS fetch (--live).
Sentiment lexicon (Egyptian dialect) with evidence, topic classification,
spike detection, rumor flag vs official statements, complaints mining,
HTML dashboard output.
Run: python3 demo.py [--live] [--out dashboard.html]
"""
import argparse, html, json, re, statistics, sys, urllib.request
from collections import Counter, defaultdict
from datetime import date, timedelta

# ---------- Synthetic corpus (CLEARLY LABELLED: illustrative examples, not real posts) ----------
# day offset 0..6, source, medium, text
RAW = [
 (0,"Youm7 (example)","news","وزير المالية: الدين العام في مسار نزولي ونستهدف خفضه تدريجيًا"),
 (0,"Facebook comment (example)","social","الضرايب غالية قوي ومش قادرين ندفع كده"),
 (0,"X post (example)","social","منظومة الفاتورة الإلكترونية شغالة كويس وشكرًا على التطوير"),
 (0,"YouTube comment (example)","social","الجمارك أفرجت عن البضاعة بسرعة، تحسن واضح"),
 (1,"Al-Ahram (example)","news","مصلحة الضرائب تعلن مد مهلة تقديم الإقرارات"),
 (1,"Facebook comment (example)","social","ليه السيستم بيقع كل مرة؟ دي مشكلة كبيرة وعايزين حل"),
 (1,"TikTok transcript (example)","video","بيقولوا الضريبة هتبقى 30% على كل حاجة، ربنا يستر"),
 (1,"X post (example)","social","الدعم وصل لمستحقيه وده كويس جدًا"),
 (2,"Cairo24 (example)","news","الجمارك: تسهيلات جديدة للمستوردين وتقليل زمن الإفراج"),
 (2,"Facebook comment (example)","social","الأسعار ولعت والمرتب مش مكفي، زهقنا"),
 (2,"YouTube comment (example)","social","تصريح الوزير عن الأجور كان واضح ومطمئن"),
 (2,"Instagram comment (example)","social","عندي شكوى: التطبيق بيهنج ومش عارف أقدم الإقرار"),
 (3,"Youm7 (example)","news","وزير المالية يتابع ملف الدين ويؤكد الالتزام بالسداد"),
 (3,"X post (example)","social","الضريبة 30% جاية في الطريق يا جماعة، استعدوا"),
 (3,"Facebook comment (example)","social","سمعت إن الضريبة هتبقى 30%، الكلام ده صح؟"),
 (3,"TikTok transcript (example)","video","الضريبة الجديدة 30% هتخرب بيوتنا، ظلم كبير"),
 (3,"Facebook comment (example)","social","مش وحش شغل الجمارك المرة دي، الإفراج كان سريع"),
 (4,"Al-Masry Al-Youm (example)","news","المالية: لا زيادة في ضريبة القيمة المضافة، النسبة ثابتة 14%"),
 (4,"X post (example)","social","يعني الضريبة 30% كانت إشاعة؟ الحمد لله"),
 (4,"Facebook comment (example)","social","شكرًا على التوضيح، كده الصورة وضحت وكويس إنكم رديتوا"),
 (4,"YouTube comment (example)","social","لسه عندي مشكلة في الفاتورة الإلكترونية، محتاج دعم فني"),
 (5,"Cairo24 (example)","news","حزمة حماية اجتماعية جديدة وزيادة الدعم للأسر الأولى بالرعاية"),
 (5,"Facebook comment (example)","social","الدعم زاد وده خبر ممتاز، ربنا يبارك"),
 (5,"X post (example)","social","الأجور لسه قليلة والأسعار غالية، محتاجين زيادة حقيقية"),
 (5,"Instagram comment (example)","social","اقتراح: اعملوا فيديوهات شرح بسيطة للضرايب"),
 (6,"Youm7 (example)","news","وزير المالية: إيرادات الضرائب ارتفعت والتحول الرقمي مستمر"),
 (6,"Facebook comment (example)","social","الخدمة اتحسنت وبقت أسرع، برافو"),
 (6,"X post (example)","social","الدين بيزيد وده مقلق جدًا، عايزين شفافية أكتر"),
]
OFFICIAL = [  # versioned ground-truth statements (illustrative)
 {"id":"OFF-1","date":"2026-12-11","source":"MoF statement (example)","topic":"taxes",
  "text":"ضريبة القيمة المضافة ثابتة عند 14% ولا زيادة مقررة","numbers":[14]},
 {"id":"OFF-2","date":"2026-12-08","source":"MoF statement (example)","topic":"debt",
  "text":"الدين العام في مسار نزولي كنسبة من الناتج المحلي","numbers":[]},
]
POS = ["كويس","ممتاز","رائع","شكرًا","شكرا","تحسن","اتحسنت","برافو","مطمئن","واضح","سريع","أسرع","الحمد لله","ربنا يبارك","وضحت","تسهيلات","حماية"]
NEG = ["غالي","غالية","ظلم","مشكلة","زهقنا","ولعت","مش قادر","مش قادرين","مقلق","بيقع","بيهنج","إشاعة","هتخرب","ربنا يستر","قليلة","مش مكفي","شكوى"]
NEGATORS = ["مش","لا","ما","مفيش"]
TOPICS = {"taxes":["ضريبة","الضريبة","ضرايب","الضرائب","إقرار","الفاتورة"],
 "customs":["جمارك","الجمارك","الإفراج","المستوردين"],
 "debt":["الدين","دين"],
 "minister":["وزير المالية","الوزير","تصريح"],
 "subsidies":["الدعم","حماية اجتماعية"],
 "wages":["الأجور","المرتب"],
 "services":["المنظومة","السيستم","التطبيق","الخدمة","الفاتورة الإلكترونية"]}
COMPLAINT = ["شكوى","مشكلة","بيقع","بيهنج","عايزين حل","محتاج دعم"]
SUGGESTION = ["اقتراح","عايزين شفافية","اعملوا"]

def sentiment(text):
    ev_pos, ev_neg, score = [], [], 0
    for w in POS:
        if w in text:
            # negation flips: "مش وحش" handled via NEG check; "مش كويس" flips pos->neg
            idx = text.find(w); before = text[max(0,idx-8):idx]
            if any(n in before for n in NEGATORS): ev_neg.append("مش "+w); score -= 1
            else: ev_pos.append(w); score += 1
    for w in NEG:
        if w in text: ev_neg.append(w); score -= 1
    if "مش وحش" in text: ev_pos.append("مش وحش"); score += 1
    label = "positive" if score > 0 else "negative" if score < 0 else "neutral"
    return label, score, ev_pos, ev_neg

def topic_of(text):
    hits = {t: sum(text.count(k) for k in ks) for t, ks in TOPICS.items()}
    best = max(hits, key=hits.get)
    return best if hits[best] else "other"

def claims(text):
    return [int(n) for n in re.findall(r"(\d+)\s*%", text)]

def rumor_flags(items):
    flags = []
    for it in items:
        for n in claims(it["text"]):
            for off in OFFICIAL:
                if off["topic"] == it["topic"] and off["numbers"] and n not in off["numbers"]:
                    flags.append({**it, "claim": n, "official": off})
    return flags

def spikes(items):
    by_day_topic = defaultdict(Counter)
    for it in items: by_day_topic[it["day"]][it["topic"]] += 1
    days = sorted(by_day_topic); out = []
    topics = {t for c in by_day_topic.values() for t in c}
    for t in topics:
        series = [by_day_topic[d][t] for d in days]
        for i in range(2, len(series)):
            base = series[:i]; mu = statistics.mean(base)
            sd = statistics.pstdev(base) or 0.5
            z = (series[i] - mu) / sd
            if series[i] >= 3 and z >= 1.5:
                out.append({"topic": t, "day": days[i], "count": series[i],
                            "baseline": round(mu,2), "z": round(z,2)})
    return out, {d: dict(by_day_topic[d]) for d in days}

def fetch_rss(url="https://feeds.bbci.co.uk/arabic/rss.xml", timeout=6):
    """Optional real lawful RSS attempt; returns titles or raises."""
    req = urllib.request.Request(url, headers={"User-Agent": "RASD360-prototype/0.1"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read().decode("utf-8", "ignore")
    return re.findall(r"<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</title>", data)[1:11]

def build_items():
    base = date(2026, 12, 7); items = []
    for i, (d, src, med, text) in enumerate(RAW):
        label, score, ep, en = sentiment(text)
        items.append({"id": i+1, "day": d, "date": str(base + timedelta(days=d)),
            "source": src, "medium": med, "text": text, "sentiment": label, "score": score,
            "evidence_pos": ep, "evidence_neg": en, "topic": topic_of(text),
            "complaint": any(k in text for k in COMPLAINT),
            "suggestion": any(k in text for k in SUGGESTION),
            "synthetic": True})
    return items

def dashboard(items, flags, spike_list, rss_titles):
    esc = html.escape
    sent = Counter(i["sentiment"] for i in items); tops = Counter(i["topic"] for i in items)
    rows = "\n".join(
        f'<tr data-topic="{i["topic"]}" data-sent="{i["sentiment"]}" data-med="{i["medium"]}">'
        f'<td>{i["date"]}</td><td>{esc(i["source"])}</td><td>{i["medium"]}</td><td>{i["topic"]}</td>'
        f'<td class="{i["sentiment"]}">{i["sentiment"]}</td>'
        f'<td dir="auto">{esc(i["text"])}<br><small>evidence: +{esc(", ".join(i["evidence_pos"]) or "—")} / −{esc(", ".join(i["evidence_neg"]) or "—")}'
        f'{" · ⚠ complaint" if i["complaint"] else ""}{" · 💡 suggestion" if i["suggestion"] else ""}</small></td></tr>'
        for i in items)
    flag_rows = "\n".join(
        f'<li dir="auto">⚠ claim <b>{f["claim"]}%</b> vs official {f["official"]["numbers"]}% '
        f'({esc(f["official"]["source"])}, {f["official"]["date"]}) — «{esc(f["text"])}» '
        f'<small>[{esc(f["source"])}, {f["date"]}] → human review</small></li>' for f in flags) or "<li>none</li>"
    spike_rows = "\n".join(
        f'<li>📈 <b>{s["topic"]}</b> day {s["day"]}: {s["count"]} items vs baseline {s["baseline"]} (z={s["z"]})</li>'
        for s in spike_list) or "<li>none</li>"
    bars = "\n".join(
        f'<div class="bar"><span>{t}</span><i style="width:{c*28}px"></i><b>{c}</b></div>'
        for t, c in tops.most_common())
    rss = ("<h2>Real RSS fetch (BBC Arabic, headlines only)</h2><ul>" +
           "".join(f'<li dir="auto">{esc(t)}</li>' for t in rss_titles) + "</ul>") if rss_titles else \
          "<p><small>Live RSS not fetched (run with --live). Corpus below is synthetic illustrative examples.</small></p>"
    return f"""<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8">
<title>RASD-360 رصد ٣٦٠ — dashboard prototype</title>
<style>body{{font-family:system-ui,sans-serif;margin:24px;background:#0b1020;color:#e8ecf8}}
.card{{background:#151c33;border-radius:14px;padding:16px;margin:14px 0}}table{{width:100%;border-collapse:collapse}}
td,th{{border-bottom:1px solid #2a3557;padding:8px;text-align:start;vertical-align:top}}
.positive{{color:#3ddc97}}.negative{{color:#ff6b6b}}.neutral{{color:#ffd166}}
.bar{{display:flex;gap:8px;align-items:center;margin:4px 0}}.bar i{{display:block;height:14px;background:#4da3ff;border-radius:4px}}
select,input{{padding:8px;border-radius:8px}}small{{color:#9fb0d8}}</style></head><body>
<h1>رصد ٣٦٠ · RASD-360 — Media 360 prototype</h1>
<p>⚠ Corpus = <b>synthetic illustrative examples</b> (labelled). Production ingests lawful RSS/APIs only.</p>
<div class="card"><h2>Sentiment</h2><p>🟢 positive {sent['positive']} · 🔴 negative {sent['negative']} · 🟡 neutral {sent['neutral']}</p>
<h2>Topic share</h2>{bars}</div>
<div class="card"><h2>🚨 Early warning — spikes</h2><ul>{spike_rows}</ul>
<h2>🧾 Rumor flags vs official statements (human review)</h2><ul>{flag_rows}</ul></div>
<div class="card">{rss}</div>
<div class="card"><h2>Stream — search / filter</h2>
<input id="q" placeholder="search text…" oninput="filt()">
<select id="ft" onchange="filt()"><option value="">all topics</option>{''.join(f'<option>{t}</option>' for t in sorted(tops))}</select>
<select id="fs" onchange="filt()"><option value="">all sentiment</option><option>positive</option><option>negative</option><option>neutral</option></select>
<select id="fm" onchange="filt()"><option value="">all media</option><option>news</option><option>social</option><option>video</option></select>
<table><tr><th>date</th><th>source</th><th>medium</th><th>topic</th><th>sentiment</th><th>text + evidence</th></tr>{rows}</table></div>
<script>function filt(){{const q=document.getElementById('q').value,ft=ft2('ft'),fs=ft2('fs'),fm=ft2('fm');
document.querySelectorAll('tr[data-topic]').forEach(r=>{{r.style.display=
(!q||r.textContent.includes(q))&&(!ft||r.dataset.topic==ft)&&(!fs||r.dataset.sent==fs)&&(!fm||r.dataset.med==fm)?'':'none'}})}}
function ft2(id){{return document.getElementById(id).value}}</script></body></html>"""

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--live", action="store_true")
    ap.add_argument("--out", default="dashboard.html"); a = ap.parse_args()
    items = build_items(); flags = rumor_flags(items); spike_list, _ = spikes(items)
    rss_titles = []
    if a.live:
        try: rss_titles = fetch_rss(); print(f"[live] RSS fetched: {len(rss_titles)} headlines")
        except Exception as e: print(f"[live] RSS fetch failed ({e}); falling back to synthetic corpus")
    sent = Counter(i["sentiment"] for i in items); tops = Counter(i["topic"] for i in items)
    print(f"RASD-360 prototype — {len(items)} synthetic items | sentiment {dict(sent)} | topics {dict(tops)}")
    print(f"complaints={sum(i['complaint'] for i in items)} suggestions={sum(i['suggestion'] for i in items)}")
    for s in spike_list: print(f"  SPIKE {s['topic']} day{s['day']}: {s['count']} vs baseline {s['baseline']} z={s['z']}")
    for f in flags: print(f"  RUMOR-FLAG claim {f['claim']}% vs official {f['official']['numbers']}% :: {f['text']}")
    with open(a.out, "w", encoding="utf-8") as fh: fh.write(dashboard(items, flags, spike_list, rss_titles))
    with open("results.json", "w", encoding="utf-8") as fh:
        json.dump({"items": items, "rumor_flags": [{k: v for k, v in f.items()} for f in flags],
                   "spikes": spike_list}, fh, ensure_ascii=False, indent=1)
    print(f"wrote {a.out} + results.json")
    # smoke assertions
    assert len(items) >= 25 and flags and spike_list
    assert any(i["evidence_neg"] for i in items if i["sentiment"] == "negative")
    print("SMOKE OK")

if __name__ == "__main__":
    main()
