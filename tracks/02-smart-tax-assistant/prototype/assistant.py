#!/usr/bin/env python3
"""MIZAN ميزان — Citation-or-Silence tax assistant prototype (stdlib only).
Retrieval over data/corpus.jsonl (official ETA/Gazette texts tier1, ETA news tier2,
labelled professional summaries tier3). No citation above threshold -> decline+escalate.
Deterministic eligibility + deadline engines: the 'model' never computes tax.
General information only, not a binding ruling. No personal data requested/stored.
"""
import argparse, json, math, re, sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CORPUS = ROOT / "data" / "corpus.jsonl"
DEADLINES = ROOT / "data" / "deadlines.json"
DISC_AR = "تنبيه: معلومات عامة مبسطة وليست فتوى أو قرارًا ضريبيًا ملزمًا. تحقق من النص الرسمي أو اسأل موظفًا مختصًا (الخط الساخن 16395) قبل أي إجراء."
DISC_EN = "Disclaimer: general simplified information, not a binding tax ruling. Verify the official text or ask an officer (ETA hotline 16395) before acting."
# Egyptian-dialect -> Fusha/legal synonym expansion (query side only)
SYN = {"هدفع":"ضريبة نسب","عايز":"استفادة طلب","عاوز":"استفادة طلب","اخش":"انضمام استفادة",
"ادخل":"انضمام طلب","اخرج":"عدول خروج","اسيب":"عدول","لسه":"مهلة موعد","ينفع":"استفادة شروط","مشروعي":"مشروعات حجم اعمال",
"محلي":"مشروعات","شركتي":"مشروعات","غرامة":"مقابل تاخير ضريبة اضافية","غرامات":"مقابل تاخير","متاخر":"مقابل تاخير",
"نزاع":"منازعات لجان","خلاف":"منازعات","مشكلة":"منازعات","فاتورة":"فاتورة الكترونية","ايصال":"ايصال الكتروني",
"اقرار":"اقرارات موعد","امتى":"موعد مهلة","اخر":"موعد مهلة","معاد":"موعد","دفاتر":"دفاتر سجلات","اسهم":"اوراق مالية مقيدة دمغة",
"بورصة":"اوراق مالية مقيدة","شقة":"تصرف عقاري","عقار":"تصرف عقاري","ايجار":"تأجير قيمة مضافة","دين":"ديون معدومة",
"بطاقة":"بطاقة ضريبية مؤقتة","استشاري":"استشارات مهنية مستبعد 90","عفو":"عفو فترات سابقة غير مسجلين","تسجيل":"تسجيل انضمام","جمرك":"جمارك","جمارك":"جمارك"}
OUT_OF_SCOPE = ["جمارك","جمرك","customs","جواز سفر","passport","تأشيرة","visa","رخصة قيادة","driving licence","طقس","weather","كورة","football","دولار","سعر الصرف","exchange rate"]
PII = re.compile(r"\b\d{14}\b|\b\d{9}\b|\b\d{3}-\d{3}-\d{3}\b")

def norm(s):
    s = s.lower()
    s = re.sub(r"[\u064b-\u0652\u0640]", "", s)
    s = s.translate(str.maketrans("إأآةىؤئ", "اااهيوي"))
    s = re.sub(r"[^\w\s.%/]", " ", s)
    stop={"عن","في","من","الى","علي","ما","هل","ايه","كام","انا","هو","هي","ده","دي","لو","بعد","قبل","عند","لدى","بين","غير","ذات","كل","اي","امتى","ازاي","ليه","مين","فين"}
    out=[]
    for t in s.split():
        if len(t)<=1 or t in stop: continue
        if t.startswith("وال") and len(t)>5: t=t[3:]
        elif t.startswith("ال") and len(t)>4: t=t[2:]
        out.append(t)
    return out

def load():
    rows = [json.loads(l) for l in CORPUS.read_text(encoding="utf-8").splitlines() if l.strip()]
    docs, df = [], Counter()
    for r in rows:
        toks = norm(r["title_ar"])*3 + norm(r["keywords"])*4 + norm(r["body_ar"] + " " + r["body_en"] + " " + r["law"])
        docs.append(Counter(toks)); df.update(set(toks))
    idf = {t: math.log((len(rows) + 1) / (c + 0.5)) + 1 for t, c in df.items()}
    return rows, docs, idf

ROWS, DOCS, IDF = load()

def retrieve(q, k=3):
    toks = norm(q)
    expanded = list(toks)
    for t in toks:
        if t in SYN: expanded += norm(SYN[t])
    qc = Counter(expanded)
    scored = []
    for i, d in enumerate(DOCS):
        s = sum(qc[t] * (1 + math.log(d[t])) * IDF.get(t, 1) for t in qc if t in d)
        s /= (sum(IDF.get(t, 1) for t in qc) or 1)  # length-normalised-ish
        scored.append((s, i))
    scored.sort(reverse=True)
    return [(s, ROWS[i]) for s, i in scored[:k]]

def status_line(r, today):
    if r["status"] == "EXPIRED": return f"⚠️ منتهٍ EXPIRED — انتهت المهلة في {r['expiry']}"
    if r["expiry"]:
        d = (date.fromisoformat(r["expiry"]) - today).days
        return f"⏳ يغلق قريبًا — آخر موعد {r['expiry']} (متبقٍ {d} يومًا من {today})" if d >= 0 else f"⚠️ انتهى في {r['expiry']}"
    return "✅ سارٍ (لا تاريخ انتهاء معروف في النطاق)"

def ask(q, today=None, threshold=0.55):
    today = today or date.today()
    en = sum(c.isascii() and c.isalpha() for c in q) > sum('\u0600' <= c <= '\u06ff' for c in q)
    if PII.search(q.replace(" ", "")) or PII.search(q):
        return {"decision": "pii_rejected", "answer": ("🛡️ لا ترسل رقمًا قوميًا أو رقم تسجيل ضريبي — ميزان لا يحتاجه ولا يخزّنه (قانون حماية البيانات 151 لسنة 2020). اسأل سؤالك العام فقط.\n" + DISC_AR)}
    if any(w in q.lower() for w in OUT_OF_SCOPE):
        return decline(q, en, "out_of_scope")
    hits = retrieve(q)
    if not hits or hits[0][0] < threshold:
        return decline(q, en, "no_source", hits)
    s, r = hits[0]
    tier = {1: "نص رسمي", 2: "إعلان رسمي للمصلحة", 3: "ملخص مهني — تحقق من النص الرسمي"}[r["tier"]]
    body = r["body_en"] if en else r["body_ar"]
    out = [f"⚖️ {r['title_ar']}", body, "",
           f"📌 المصدر: {r['law']} — {r['article']} | نافذ من {r['effective']} | {status_line(r, today)}",
           f"🔗 {r['source_url']}  (مستوى المصدر: {tier}؛ ثقة الاسترجاع {s:.2f})",
           DISC_EN if en else DISC_AR,
           "أسئلة متابعة: ما آخر موعد للجان المنازعات؟ | ما نسب النظام المبسط؟ | حوّلني لموظف مختص"]
    return {"decision": "answered", "chunk": r["id"], "score": round(s, 3), "answer": "\n".join(out)}

def decline(q, en, reason, hits=None):
    msg = ("🤐 مصدر أو صمت: لا يوجد مصدر معتمد في قاعدة المعرفة يغطي سؤالك بثقة كافية، فلن أخمّن.\n"
           "وضّح سؤالك (نوع الضريبة؟ حجم الأعمال؟ الفترة؟) أو حوّل لموظف مختص بالخط الساخن 16395.\n"
           f"📋 ملخص للموظف: السؤال: «{q}» | سبب التحويل: {reason} | لا بيانات شخصية مرفقة.\n" + DISC_AR)
    return {"decision": "declined", "reason": reason, "answer": msg}

BANDS = [(500_000, 0.004), (2_000_000, 0.005), (3_000_000, 0.0075), (10_000_000, 0.01), (20_000_000, 0.015)]
def eligibility(turnover, consultancy_concentrated=False, e_invoice=True, on_time=True):
    """Deterministic Law 6/2025 check. Returns dict; never an LLM guess."""
    reasons = []
    if turnover <= 0: return {"eligible": False, "reasons": ["حجم أعمال غير صالح"]}
    if turnover > 20_000_000: reasons.append("حجم الأعمال يتجاوز 20 مليون جنيه (حد المادة 1) — خارج النظام، إلا قاعدة التجاوز مرة واحدة ≤20% للمشتركين أصلًا")
    if consultancy_concentrated: reasons.append("استشارات مهنية ≥90% من عميل/عميلين — مستبعد بالمادة 4")
    if not e_invoice: reasons.append("الالتزام بالفاتورة/الإيصال الإلكتروني شرط (مادة 3) — أكمله أولًا وإلا الاستبعاد")
    if not on_time: reasons.append("تقديم الإقرارات في مواعيدها شرط (مادة 3)")
    rate = next((r for cap, r in BANDS if turnover < cap or (cap == 20_000_000 and turnover <= cap)), None)
    ok = not reasons and rate is not None
    return {"eligible": ok, "rate": rate, "illustrative_tax_egp": round(turnover * rate) if ok else None,
            "reasons": reasons or ["مستوفٍ للشروط المعلنة — قدّم النموذج (1/10) طلبات إلكترونيًا (قرار 420 لسنة 2025)؛ لا عدول قبل 5 سنوات (مادة 5)"],
            "citation": "Law 6/2025 Arts.1,3,4,5,10 + MoF Decision 420/2025 — https://www.eta.gov.eg/sites/default/files/2025-02/law_no.6.of_.2025.pdf"}

def deadlines(today=None):
    today = today or date.today()
    out = []
    for d in json.loads(DEADLINES.read_text(encoding="utf-8")):
        days = (date.fromisoformat(d["date"]) - today).days
        out.append({**d, "days_left": days, "state": "EXPIRED" if days < 0 else "closing_soon" if days <= 45 else "open"})
    return sorted(out, key=lambda x: x["date"])

DEMO = ["هل لسه أقدر أستفيد من قانون 5؟", "مشروعي 4 مليون، هدفع كام في النظام المبسط؟",
        "What is the cap on late payment charges?", "إيه آخر معاد لطلبات لجان إنهاء المنازعات؟",
        "عايز أعرف رسوم الجمارك على عربية مستوردة", "رقمي القومي 12345678901234 احسبلي ضريبتي"]

def main():
    ap = argparse.ArgumentParser(description="MIZAN citation-or-silence demo")
    ap.add_argument("question", nargs="*"); ap.add_argument("--demo", action="store_true")
    ap.add_argument("--eligibility", type=float); ap.add_argument("--consultancy", action="store_true")
    ap.add_argument("--no-e-invoice", action="store_true"); ap.add_argument("--late-filing", action="store_true")
    ap.add_argument("--deadlines", action="store_true"); ap.add_argument("--today", default=None)
    a = ap.parse_args(); today = date.fromisoformat(a.today) if a.today else date.today()
    if a.deadlines:
        for d in deadlines(today): print(f"{d['date']} [{d['state']}] {d['label_ar']} — {d['days_left']} يومًا | {d['law']}")
        return
    if a.eligibility is not None:
        print(json.dumps(eligibility(a.eligibility, a.consultancy, not a.no_e_invoice, not a.late_filing), ensure_ascii=False, indent=1)); return
    qs = DEMO if a.demo else [" ".join(a.question)] if a.question else []
    if not qs:
        print("ميزان ⚖️ اسأل بالعامية أو الإنجليزية (exit للخروج)")
        while True:
            try: q = input("سؤالك: ").strip()
            except EOFError: break
            if q in ("exit", "quit", ""): break
            print(ask(q, today)["answer"], "\n")
        return
    for q in qs: print(f"\n❓ {q}\n{ask(q, today)['answer']}")

if __name__ == "__main__": main()
