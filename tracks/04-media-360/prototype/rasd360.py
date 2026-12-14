#!/usr/bin/env python3
"""RASD-360 v2 — real-data prototype. Stdlib only.
Inputs: ../data/rss_headlines.json (234 real RSS), arsarcasm_egypt_sample.json (MIT),
mof_official_sample.json (public MoF snippets).
Outputs: results_v2.json + dashboard.html. Method: transparent Egyptian lexicon
baseline (evidence spans) — production swaps in CAMeLBERT-DA fine-tune (see GITHUB_RESEARCH.md).
"""
import json, re, html, statistics, os
from collections import Counter, defaultdict
HERE=os.path.dirname(os.path.abspath(__file__)); DATA=os.path.join(HERE,"..","data")
POS=["كويس","ممتاز","رائع","شكرًا","شكرا","تحسن","برافو","مطمئن","نجاح","ارتفع","ارتفاع","نمو","تسهيلات","حماية","دعم","زيادة","مكسب","فوز","انخفاض التضخم","استقرار","تطوير","إصلاح","ثقة","حلو","جميل","سعيد","فرحة","أمل","تقدم","إنجاز"]
NEG=["غالي","غالية","ظلم","مشكلة","زهقنا","ولعت","مقلق","إشاعة","أزمة","خسارة","تراجع","انخفاض","عجز","ديون","تضخم","بطالة","احتجاج","غضب","فشل","فساد","حادث","قتل","حرب","هجوم","عقوبات","انهيار","خطر","تحذير","احذروا","احتيال","سرقة","اعتقال","وفاة","إصابة","دمار","كارثة","صعب","سيئ","وحش","زفت","قرف","تعب","هم"]
NEGATORS=["مش","لا","ما","مفيش","لن","لم"]
TOPICS={"taxes":["ضريبة","الضرائب","ضرائب","tax"],"customs":["جمارك","الجمارك","customs"],"debt":["الدين","ديون","سندات","أذون الخزانة","debt","bonds"],"minister":["وزير المالية","كجوك","finance minister"],"subsidies":["الدعم","حماية اجتماعية","subsid"],"wages":["الأجور","مرتبات","رواتب","wage","salar"],"economy":["اقتصاد","التضخم","النمو","الموازنة","econom","inflation","budget"],"services":["الخدمة","المنظومة","تطبيق","service"]}
def sentiment(text):
    evp,evn,score=[],[],0
    for w in POS:
        if w in text:
            i=text.find(w); before=text[max(0,i-10):i]
            if any(n in before.split() for n in NEGATORS): evn.append("مش+"+w); score-=1
            else: evp.append(w); score+=1
    for w in NEG:
        if w in text:
            i=text.find(w); before=text[max(0,i-10):i]
            if any(n in before.split() for n in NEGATORS): evp.append("مش+"+w); score+=1
            else: evn.append(w); score-=1
    return ("positive" if score>0 else "negative" if score<0 else "neutral"),score,evp,evn
def topic_of(text):
    hits={t:sum(text.lower().count(k.lower()) for k in ks) for t,ks in TOPICS.items()}
    b=max(hits,key=hits.get); return b if hits[b] else "other"
def numbers(text): return [float(n) for n in re.findall(r"(\d+(?:\.\d+)?)\s*%",text)]
def main():
    rss=json.load(open(os.path.join(DATA,"rss_headlines.json"),encoding="utf-8"))
    egy=json.load(open(os.path.join(DATA,"arsarcasm_egypt_sample.json"),encoding="utf-8"))
    mof=json.load(open(os.path.join(DATA,"mof_official_sample.json"),encoding="utf-8"))
    items=[]
    for i,h in enumerate(rss["items"]):
        lab,sc,ep,en=sentiment(h["title"]+" "+h["description"])
        items.append({**h,"id":i+1,"sentiment":lab,"score":sc,"evidence_pos":ep,"evidence_neg":en,"topic":topic_of(h["title"]+" "+h["description"]),"claims_pct":numbers(h["title"]+" "+h["description"])})
    # Gold evaluation on Egyptian sample (honest baseline)
    goldmap={"POS":"positive","NEG":"negative","NEU":"neutral"}; correct=0; conf=Counter()
    for r in egy["sample_first_200_egypt"]:
        pred,_,_,_=sentiment(r["tweet"]); gold=goldmap[r["sentiment"]]
        correct+=pred==gold; conf[(gold,pred)]+=1
    acc=correct/len(egy["sample_first_200_egypt"])
    # Claim matching: numeric % claims in headlines vs numbers in official snippets
    official_nums=sorted({n for s in mof["snippets"] for n in numbers(s)})
    flags=[{"title":it["title"],"source":it["source"],"claim_pct":c,"official_pct_found":official_nums,"verdict":"needs_human_review_no_matching_official_number" if c not in official_nums else "matches_official_number"}
           for it in items for c in it["claims_pct"]]
    # Spike: per-source topic concentration (sample snapshot, labelled as such)
    by=defaultdict(Counter)
    for it in items: by[it["source"]][it["topic"]]+=1
    spikes=[]
    for src,c in by.items():
        vals=list(c.values()); mu=statistics.mean(vals); sd=statistics.pstdev(vals) or 0.5
        for t,v in c.items():
            z=(v-mu)/sd
            if v>=5 and z>=1.2: spikes.append({"source":src,"topic":t,"count":v,"baseline_mean":round(mu,2),"z":round(z,2),"note":"snapshot concentration, not time-series spike"})
    res={"fetched_at":"2026-12-14","headlines":len(items),"by_source":dict(Counter(i["source"] for i in items)),
         "sentiment":dict(Counter(i["sentiment"] for i in items)),"topics":dict(Counter(i["topic"] for i in items)),
         "egypt_gold_eval":{"n":len(egy["sample_first_200_egypt"]),"lexicon_accuracy":round(acc,3),"confusion":{f"{k[0]}->{k[1]}":v for k,v in conf.items()},"note":"Transparent lexicon baseline on ArSarcasm-v2 Egypt sample (MIT); sarcasm-heavy, expect low score — this is why CAMeLBERT-DA fine-tune is the production path"},
         "claim_flags":flags[:40],"official_pct_numbers":official_nums,"concentration_spikes":spikes,"items":items}
    json.dump(res,open(os.path.join(HERE,"results_v2.json"),"w",encoding="utf-8"),ensure_ascii=False,indent=1)
    # dashboard
    esc=html.escape
    rows="".join(f'<tr><td>{esc(i["source"])}</td><td>{i["topic"]}</td><td class="{i["sentiment"]}">{i["sentiment"]}</td><td dir="auto">{esc(i["title"])}<br><small>+{esc(", ".join(i["evidence_pos"]) or "—")} / −{esc(", ".join(i["evidence_neg"]) or "—")} · {esc(i["published"])}</small></td></tr>' for i in items[:120])
    doc=f"""<!DOCTYPE html><html lang="ar"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>رصد ٣٦٠ — لوحة حقيقية</title>
<style>body{{font-family:system-ui;margin:20px;background:#0b1020;color:#e8ecf8}}table{{width:100%;border-collapse:collapse}}td{{border-bottom:1px solid #2a3557;padding:8px}}.positive{{color:#3ddc97}}.negative{{color:#ff6b6b}}.neutral{{color:#ffd166}}small{{color:#9fb0d8}}.card{{background:#151c33;border-radius:14px;padding:16px;margin:12px 0}}</style></head><body>
<h1>رصد ٣٦٠ · RASD-360 — {len(items)} عنوان RSS حقيقي (2026-12-14)</h1>
<div class="card"><p>المشاعر (معجم شفاف): {esc(str(res['sentiment']))}</p><p>المواضيع: {esc(str(res['topics']))}</p>
<p>تقييم ذهبي مصري: دقة المعجم {acc:.1%} على {res['egypt_gold_eval']['n']} تغريدة مصرية (ArSarcasm-v2) — خط أساس صادق، والإنتاج بـ CAMeLBERT-DA.</p>
<p>ادعاءات رقمية للمراجعة: {len(flags)} · تركيزات موضوعية: {esc(str(spikes[:5]))}</p></div>
<table>{rows}</table></body></html>"""
    open(os.path.join(HERE,"dashboard.html"),"w",encoding="utf-8").write(doc)
    print(f"headlines={len(items)} sentiment={res['sentiment']} topics={res['topics']}")
    print(f"egypt gold lexicon accuracy={acc:.3f} n=200 confusion={dict(conf)}")
    print(f"claim_flags={len(flags)} official_pct={official_nums} spikes={spikes}")
if __name__=="__main__": main()
