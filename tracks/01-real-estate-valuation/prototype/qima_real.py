#!/usr/bin/env python3
"""QIMA v2 — REAL-DATA prototype (ITIDA Impact Hackathon 2026, RE-01).
Stdlib only. Trains/evaluates on 1,000 real Egypt listings (CC-BY-4.0,
elsiddik/egypt-real-estate-prices-compounds-2026; PropertyFinder/Nawy/Aqarmap/
Dubizzle asking prices scraped 2026-09-15..2026-11-05 — see ../data/DATA_CARD.md).
Asking != transaction: output is INDICATIVE, with interval + confidence grade.
Model: hedonic ridge on log(cash-equivalent EGP/m2) blended with adjusted
comparables; installment prices converted to present value before training.
"""
import argparse, csv, html, json, math, pathlib, random, statistics, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "egypt_real_estate_listings_1000.csv"
BENCH = ROOT / "data" / "compound_benchmarks_egp_per_sqm.csv"

def pv_factor(years, down_pct, rate=0.18):
    """PV of installment list price: down payment + discounted monthly annuity."""
    if not years or years <= 0: return 1.0
    down = min(max((down_pct or 10.0) / 100.0, 0.0), 0.95)
    n = max(1, round(years * 12)); r = rate / 12
    return down + ((1 - down) / n) * (1 - (1 + r) ** -n) / r

def fnum(v):
    try: return float(v)
    except (TypeError, ValueError): return None

def load(rate=0.18):
    rows, dropped = [], 0
    for r in csv.DictReader(open(DATA, encoding="utf-8")):
        price, area = fnum(r["priceEgp"]), fnum(r["areaSqm"])
        if not price or not area or area < 20 or area > 3000: dropped += 1; continue
        ppm = price / area
        if ppm < 8000 or ppm > 400000: dropped += 1; continue  # bait/outlier trim
        yrs, down = fnum(r["installmentYears"]), fnum(r["downPaymentPercent"])
        is_inst = "nstallment" in (r["paymentMethod"] or "") or (yrs or 0) >= 2
        pv = pv_factor(yrs, down, rate) if is_inst and yrs else 1.0
        rows.append(dict(id=r["portalListingId"], portal=r["portal"], city=r["city"],
            district=r["district"], compound=r["compoundName"], ptype=r["propertyType"],
            area=area, bed=fnum(r["bedrooms"]) or 0, bath=fnum(r["bathrooms"]) or 0,
            finish=r["finishingStatus"] or "Unknown", completion=r["completionStatus"] or "Unknown",
            price=price, ppm_list=ppm, pv=pv, ppm_cash=ppm * pv,
            years=yrs or 0, down=down, lat=fnum(r["latitude"]), lon=fnum(r["longitude"]),
            scraped=(r["scrapedAt"] or "")[:10], portal2=r["portal"], seller=r["sellerType"] or "Unknown"))
    seen=set(); ded=[]
    for r in rows:
        k=(r["city"],r["ptype"],round(r["area"]),round(r["price"]))
        if k in seen: dropped+=1; continue
        seen.add(k); ded.append(r)
    rows=ded
    from collections import Counter
    for key, thr in (("district",8),("compound",5)):
        c=Counter(r[key] for r in rows)
        for r in rows: r[key+"_g"]=r[key] if c[r[key]]>=thr else "Other"
    return rows, dropped

CATS = ["city","district_g","compound_g","ptype","finish","completion","portal2"]
def design(rows, levels=None):
    if levels is None:
        levels = {c: sorted({r[c] for r in rows}) for c in CATS}
    names = ["intercept", "log_area", "bed", "bath"] + \
            [f"{c}={v}" for c in CATS for v in levels[c][1:]]
    X = []
    for r in rows:
        x = [1.0, math.log(r["area"] / 150), r["bed"], r["bath"]]
        for c in CATS: x += [1.0 if r[c] == v else 0.0 for v in levels[c][1:]]
        X.append(x)
    return X, names, levels

def ridge(X, y, lam=2.0):
    n = len(X[0]); A = [[0.0]*n for _ in range(n)]; b = [0.0]*n
    for xi, yi in zip(X, y):
        for i in range(n):
            b[i] += xi[i]*yi
            for j in range(n): A[i][j] += xi[i]*xi[j]
    for i in range(1, n): A[i][i] += lam
    for i in range(n):  # Gaussian elimination, partial pivot
        p = max(range(i, n), key=lambda k: abs(A[k][i])); A[i], A[p] = A[p], A[i]; b[i], b[p] = b[p], b[i]
        for k in range(i+1, n):
            m = A[k][i]/A[i][i]
            for j in range(i, n): A[k][j] -= m*A[i][j]
            b[k] -= m*b[i]
    w = [0.0]*n
    for i in range(n-1, -1, -1):
        w[i] = (b[i] - sum(A[i][j]*w[j] for j in range(i+1, n))) / A[i][i]
    return w

def predict(w, x): return math.exp(sum(wi*xi for wi, xi in zip(w, x)))

def evaluate(rows, seed=7):
    idx = list(range(len(rows))); random.Random(seed).shuffle(idx)
    cut = int(0.8*len(idx)); tr = [rows[i] for i in idx[:cut]]; te = [rows[i] for i in idx[cut:]]
    X, names, levels = design(tr); w = ridge(X, [math.log(r["ppm_cash"]) for r in tr])
    Xt, _, _ = design(te, levels)
    errs, by_city = [], {}
    for r, x in zip(te, Xt):
        e = abs(predict(w, x) - r["ppm_cash"]) / r["ppm_cash"]; errs.append(e)
        by_city.setdefault(r["city"], []).append(e)
    resid = sorted(abs(math.log(predict(w, x)/r["ppm_cash"])) for r, x in zip(te, Xt))
    q80 = resid[int(0.8*len(resid))]
    return dict(holdout_n=len(te), train_n=len(tr),
        MedAPE_pct=round(100*statistics.median(errs), 1),
        within_15_pct=round(100*sum(e <= .15 for e in errs)/len(errs), 1),
        within_25_pct=round(100*sum(e <= .25 for e in errs)/len(errs), 1),
        log_resid_q80=round(q80, 3),
        by_city={c: dict(n=len(v), MedAPE_pct=round(100*statistics.median(v), 1))
                 for c, v in sorted(by_city.items()) if len(v) >= 8},
        note="real asking listings holdout; asking!=sale, not transaction accuracy"), w, names, levels, q80

def estimate(rows, w, names, levels, q80, city, ptype, area, bed, bath, finish, completion):
    subj = dict(city=city, district_g="Other", compound_g="Other", portal2="PropertyFinder Egypt", ptype=ptype, area=area, bed=bed, bath=bath, finish=finish, completion=completion)
    x = design([subj], levels)[0][0]; hed = predict(w, x)
    tiers = [("same city + type", [r for r in rows if r["city"]==city and r["ptype"]==ptype]),
             ("same city, any type", [r for r in rows if r["city"]==city]),
             ("all Egypt (widened)", rows)]
    tier, pool = next((t, p) for t, p in tiers if len(p) >= 8)
    def dist(r): return abs(math.log(r["area"]/area)) + 0.25*abs(r["bed"]-bed) + (0 if r["ptype"]==ptype else .5)
    comps = sorted(pool, key=dist)[:8]
    comp_ppm = statistics.median(c["ppm_cash"] for c in comps)
    ppm = 0.5*hed + 0.5*comp_ppm
    grade = "A" if tier.startswith("same city +") and len(pool) >= 40 else \
            "B" if tier.startswith("same city +") else "C" if "any type" in tier else "D"
    widen = {"A":1.0,"B":1.15,"C":1.4,"D":1.8}[grade]
    lo, hi = ppm*math.exp(-q80*widen), ppm*math.exp(q80*widen)
    factors = sorted(((names[i], w[i]*x[i]) for i in range(len(names)) if x[i]),
                     key=lambda t: -abs(t[1]))[:6]
    return dict(city=city, ptype=ptype, area=area, ppm_cash=round(ppm),
        value_egp=round(ppm*area), interval_80=[round(lo*area), round(hi*area)],
        grade=grade, tier=tier, pool_n=len(pool), hedonic_ppm=round(hed),
        comps_ppm=round(comp_ppm), factors=[(a, round(b,3)) for a,b in factors],
        comps=[dict(id=c["id"], portal=c["portal"], city=c["city"], compound=c["compound"],
                    ptype=c["ptype"], area=c["area"], ppm_list=round(c["ppm_list"]),
                    years=c["years"], pv=round(c["pv"],3), ppm_cash=round(c["ppm_cash"]),
                    scraped=c["scraped"]) for c in comps],
        rental_monthly_egp=round(ppm*area*0.055/12),
        rental_note="indicative @5.5% gross yield assumption (labelled; rent model = Phase 2)")

def price_map(rows):
    out = {}
    for r in rows: out.setdefault(r["city"], []).append(r)
    return {c: dict(n=len(v), median_list_ppm=round(statistics.median(x["ppm_list"] for x in v)),
                    median_cash_ppm=round(statistics.median(x["ppm_cash"] for x in v)),
                    installment_share_pct=round(100*sum(x["pv"]<1 for x in v)/len(v)))
            for c, v in sorted(out.items(), key=lambda kv: -len(kv[1]))}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--city", default="New Cairo"); ap.add_argument("--type", default="Apartment")
    ap.add_argument("--area", type=float, default=150); ap.add_argument("--bed", type=float, default=3)
    ap.add_argument("--bath", type=float, default=2); ap.add_argument("--finish", default="Fully Finished")
    ap.add_argument("--completion", default="Ready"); ap.add_argument("--rate", type=float, default=0.18)
    ap.add_argument("--selftest", action="store_true"); ap.add_argument("--html", action="store_true")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    rows, dropped = load(a.rate)
    ev, w, names, levels, q80 = evaluate(rows)
    # refit on all rows for the estimate
    X, names, levels = design(rows); w = ridge(X, [math.log(r["ppm_cash"]) for r in rows])
    est = estimate(rows, w, names, levels, q80, a.city, a.type, a.area, a.bed, a.bath, a.finish, a.completion)
    pm = price_map(rows)
    if a.json:
        print(json.dumps(dict(rows=len(rows), dropped=dropped, eval=ev, estimate=est, price_map=pm), ensure_ascii=False, indent=1)); return
    print(f"قيمة QIMA v2 — REAL DATA | usable listings {len(rows)} (dropped {dropped} outliers/incomplete)")
    print(f"Subject: {a.area:.0f} m2 {a.type} in {a.city}, {a.bed:.0f} bed/{a.bath:.0f} bath, {a.finish}, {a.completion}")
    print(f"Market value (cash-equiv): {est['value_egp']:,} EGP  ({est['ppm_cash']:,} EGP/m2)")
    print(f"80% interval: {est['interval_80'][0]:,} – {est['interval_80'][1]:,} EGP | Confidence {est['grade']} | tier: {est['tier']} (pool n={est['pool_n']})")
    print(f"Blend: hedonic {est['hedonic_ppm']:,} + comparables median {est['comps_ppm']:,} EGP/m2")
    print(f"Rental indicative: {est['rental_monthly_egp']:,} EGP/month ({est['rental_note']})")
    print("Top factors (log contribution):", ", ".join(f"{k} {v:+.3f}" for k, v in est["factors"]))
    print("Comparables (real listings; installment list -> cash PV):")
    for c in est["comps"]:
        print(f"  #{c['id']} {c['portal']} {c['city']}/{c['compound']} {c['ptype']} {c['area']:.0f}m2 "
              f"list {c['ppm_list']:,} ({c['years']}y,pv {c['pv']}) -> cash {c['ppm_cash']:,} EGP/m2 [{c['scraped']}]")
    print("Price map (real sample medians, EGP/m2): city | n | list | cash-equiv | installment %")
    for c, v in pm.items(): print(f"  {c:16s} {v['n']:4d} {v['median_list_ppm']:8,} {v['median_cash_ppm']:8,} {v['installment_share_pct']:3d}%")
    print(f"PV check: 8y/10% down @18% factor={pv_factor(8,10):.3f} (nominal 100 -> PV {100*pv_factor(8,10):.1f})")
    if a.selftest: print("SELFTEST:", json.dumps(ev, ensure_ascii=False))
    if a.html:
        esc = html.escape
        comp_rows = "".join(f"<tr><td>{esc(str(c['portal']))}</td><td>{esc(c['city'])}/{esc(c['compound'])}</td>"
            f"<td>{c['area']:.0f}</td><td>{c['ppm_list']:,}</td><td>{c['years']}</td><td>{c['ppm_cash']:,}</td><td>{c['scraped']}</td></tr>" for c in est["comps"])
        map_rows = "".join(f"<tr><td>{esc(c)}</td><td>{v['n']}</td><td>{v['median_list_ppm']:,}</td><td>{v['median_cash_ppm']:,}</td><td>{v['installment_share_pct']}%</td></tr>" for c, v in pm.items())
        doc = f"""<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>قيمة QIMA — تقرير تقدير استرشادي</title><style>body{{font-family:system-ui;background:#0b0b10;color:#f5f1e8;margin:0;padding:28px}}
.card{{max-width:900px;margin:auto;background:#15151d;border:1px solid #c9a227;border-radius:16px;padding:28px}}
.big{{font-size:42px;color:#e8c766;font-weight:800}}table{{width:100%;border-collapse:collapse;margin:14px 0}}
td,th{{border-bottom:1px solid #333;padding:8px;text-align:right}}.mut{{color:#aaa;font-size:14px}}</style></head><body><div class="card">
<h1>قيمة QIMA — كل رقم له دليل</h1><p>{a.area:.0f} م² {esc(a.type)} — {esc(a.city)} · ثقة {est['grade']} · {esc(est['tier'])}</p>
<div class="big">{est['value_egp']:,} ج.م</div><p>{est['ppm_cash']:,} ج.م/م² نقدي مكافئ · فترة ٨٠٪: {est['interval_80'][0]:,} – {est['interval_80'][1]:,} ج.م</p>
<p>إيجار استرشادي: {est['rental_monthly_egp']:,} ج.م/شهر <span class="mut">({esc(est['rental_note'])})</span></p>
<h2>المقارنات الحقيقية (قائمة ← نقدي)</h2><table><tr><th>المصدر</th><th>المكان</th><th>م²</th><th>قائمة/م²</th><th>سنوات</th><th>نقدي/م²</th><th>تاريخ</th></tr>{comp_rows}</table>
<h2>خريطة الأسعار (وسيط العينة الحقيقية)</h2><table><tr><th>مدينة</th><th>n</th><th>قائمة</th><th>نقدي</th><th>تقسيط</th></tr>{map_rows}</table>
<p class="mut">بيانات حقيقية CC-BY-4.0 (elsiddik/egypt-real-estate-prices-compounds-2026)، أسعار عرض لا بيع فعلي — تقدير استرشادي فقط.
Holdout MedAPE {ev['MedAPE_pct']}% · within ±15%: {ev['within_15_pct']}% (n={ev['holdout_n']}).</p></div></body></html>"""
        (pathlib.Path(__file__).parent / "report_real.html").write_text(doc, encoding="utf-8")
        print("Wrote report_real.html")

if __name__ == "__main__": main()
