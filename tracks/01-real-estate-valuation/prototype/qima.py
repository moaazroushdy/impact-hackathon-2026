#!/usr/bin/env python3
"""QIMA prototype — RE-01 Smart Real Estate Valuation (ITIDA Impact Hackathon 2026).
Stdlib only. SYNTHETIC-BUT-REALISTIC data (seeded); NOT real listings, NOT a valuation.
Model: hedonic ridge regression (log EGP/m2) blended with adjusted comparables.
Features: installment->present-value, widening search, confidence, rental value, price map.
"""
import argparse, csv, html, json, math, random, statistics, sys
from dataclasses import dataclass, asdict

# zone: (city, base EGP/m2 residential finished resale-ish 2026 anchor, lat, lon, rent yield)
ZONES = {
 "New Cairo (التجمع)": ("Cairo",62000,30.03,31.47,.036),
 "Nasr City (مدينة نصر)": ("Cairo",34000,30.06,31.34,.050),
 "Maadi (المعادي)": ("Cairo",38000,29.96,31.25,.053),
 "Zamalek (الزمالك)": ("Cairo",75000,30.06,31.22,.040),
 "New Capital (العاصمة الإدارية)": ("Cairo",52000,30.01,31.75,.038),
 "6th of October (٦ أكتوبر)": ("Giza",40000,29.93,30.92,.059),
 "Sheikh Zayed (الشيخ زايد)": ("Giza",56000,30.01,30.98,.061),
 "Alexandria Smouha (سموحة)": ("Alexandria",42000,31.21,29.95,.048),
 "Mansoura (المنصورة)": ("Dakahlia",26000,31.04,31.38,.055),
 "Tanta (طنطا)": ("Gharbia",22000,30.79,31.00,.056),
 "Assiut (أسيوط)": ("Assiut",19000,27.18,31.18,.058),
 "Luxor (الأقصر)": ("Luxor",24000,25.69,32.64,.052),
}
TYPES = {  # multiplier vs residential, typical gross rental yield
 "residential":(1.00,.048),"commercial":(1.85,.075),"admin":(1.35,.065),
 "industrial":(0.55,.085),"hotel":(1.60,.090),"land":(0.70,.020)}
FINISH = {"core_shell":0.82,"semi_finished":0.92,"finished":1.00,"luxury":1.18}

@dataclass
class Listing:
    id:int; zone:str; city:str; use:str; area:float; rooms:int; age:float
    floor:int; finish:str; dist_metro_km:float; dist_school_km:float
    price_egp:float; ppm:float; source:str; date:str; installment_years:int

def pv_factor(years, down=0.10, rate=0.18):
    """Present value of an installment list price: down + annuity discounted.
    e.g. 8y plan at 18% discount -> PV well below nominal list price."""
    if years<=0: return 1.0
    n=years*12; r=rate/12; monthly=(1-down)/n
    return down + monthly*(1-(1+r)**-n)/r

def gen(n=2400, seed=42):
    rng=random.Random(seed); out=[]
    zones=list(ZONES)
    for i in range(n):
        z=rng.choices(zones,weights=[16,14,8,4,12,13,10,7,6,4,3,3])[0]
        city,base,lat,lon,yld=ZONES[z]
        use=rng.choices(list(TYPES),weights=[62,12,8,5,3,10])[0]
        area=round(rng.lognormvariate(math.log(140 if use!="land" else 450),0.55))
        area=max(35,min(area,2500))
        rooms=max(1,min(8,round(area/45+rng.gauss(0,0.7)))) if use=="residential" else 0
        age=max(0,rng.expovariate(1/9)); floor=rng.randint(0,14) if use in("residential","admin") else 0
        finish=rng.choices(list(FINISH),weights=[15,25,45,15])[0] if use!="land" else "core_shell"
        dm=round(abs(rng.gauss(2.2,1.8)),2); ds=round(abs(rng.gauss(1.1,0.9)),2)
        ppm=base*TYPES[use][0]*FINISH[finish]
        ppm*= (area/140)**-0.06                      # larger units: lower EGP/m2
        ppm*= math.exp(-0.012*age)                   # depreciation
        ppm*= math.exp(-0.045*min(dm,6))             # metro proximity premium
        ppm*= math.exp(-0.03*min(ds,4))
        ppm*= 1+0.004*min(floor,10)
        ppm*= math.exp(rng.gauss(0,0.11))            # market noise
        years=rng.choice([0,0,0,5,7,8,10]) if use!="land" else rng.choice([0,0,3,5])
        nominal_ppm=ppm/pv_factor(years) if years else ppm  # list price inflated by installments
        out.append(Listing(i+1,z,city,use,area,rooms,round(age,1),floor,finish,dm,ds,
            round(nominal_ppm*area),round(nominal_ppm), "synthetic-seed42","2026-12-01",years))
    return out

def cash_ppm(l): return l.ppm*pv_factor(l.installment_years)

# --- hedonic ridge regression on log(cash EGP/m2), normal equations + Gauss elim ---
def feats(zone,use,area,age,floor,finish,dist_metro_km,dist_school_km):
    x=[1.0, math.log(area/140), age/10, min(floor,10)/10,
       {"core_shell":-1,"semi_finished":-.4,"finished":0,"luxury":1}[finish],
       min(dist_metro_km,6), min(dist_school_km,4)]
    x+=[1.0 if z==zone else 0.0 for z in list(ZONES)[1:]]
    x+=[1.0 if u==use else 0.0 for u in list(TYPES)[1:]]
    return x
NAMES=["intercept","log(area/140)","age/10y","floor/10","finish","dist_metro_km","dist_school_km"] \
      +[f"zone:{z}" for z in list(ZONES)[1:]]+[f"use:{u}" for u in list(TYPES)[1:]]

def solve(A,b):
    n=len(b); M=[row[:]+[b[i]] for i,row in enumerate(A)]
    for c in range(n):
        p=max(range(c,n),key=lambda r:abs(M[r][c])); M[c],M[p]=M[p],M[c]
        d=M[c][c]
        for j in range(c,n+1): M[c][j]/=d
        for r in range(n):
            if r!=c and M[r][c]:
                f=M[r][c]
                for j in range(c,n+1): M[r][j]-=f*M[c][j]
    return [M[i][n] for i in range(n)]

def train(rows, lam=8.0):
    X=[feats(r.zone,r.use,r.area,r.age,r.floor,r.finish,r.dist_metro_km,r.dist_school_km) for r in rows]
    y=[math.log(cash_ppm(r)) for r in rows]; k=len(X[0])
    A=[[sum(X[t][i]*X[t][j] for t in range(len(X)))+(lam if i==j and i>0 else 0) for j in range(k)] for i in range(k)]
    b=[sum(X[t][i]*y[t] for t in range(len(X))) for i in range(k)]
    w=solve(A,b)
    resid=[y[t]-sum(w[j]*X[t][j] for j in range(k)) for t in range(len(X))]
    return w, statistics.pstdev(resid)

def hedonic_ppm(w,**kw):
    x=feats(**kw); return math.exp(sum(a*b for a,b in zip(w,x))), x

def comparables(rows, target, k=8):
    """Widening search: same zone+use -> same city+use -> any zone same use.
    Each comp adjusted to target via hedonic feature deltas (done by caller ratio)."""
    tiers=[("same zone + use",[r for r in rows if r.zone==target['zone'] and r.use==target['use']]),
           ("same city + use (widened)",[r for r in rows if r.city==ZONES[target['zone']][0] and r.use==target['use']]),
           ("same use, nearby zones (widened)",[r for r in rows if r.use==target['use']])]
    for label,pool in tiers:
        if len(pool)>=k or label.startswith("same use"):
            def dist(r):
                return (abs(math.log(r.area/target['area']))*2+abs(r.age-target['age'])/15
                        +abs(r.dist_metro_km-target['dist_metro_km'])/3
                        +(0 if r.zone==target['zone'] else 0.8)+(0 if r.finish==target['finish'] else 0.3))
            return label, sorted(pool,key=dist)[:k]
    return tiers[-1][0], []

def valuate(rows,w,sigma,target):
    h_ppm,x=hedonic_ppm(w,**target)
    tier,comps=comparables(rows,target)
    adj=[]
    for c in comps:
        c_ppm,_=hedonic_ppm(w,zone=c.zone,use=c.use,area=c.area,age=c.age,floor=c.floor,
                            finish=c.finish,dist_metro_km=c.dist_metro_km,dist_school_km=c.dist_school_km)
        adj.append(cash_ppm(c)*h_ppm/c_ppm)   # comp cash ppm adjusted to target features
    comp_ppm=statistics.median(adj) if adj else h_ppm
    spread=(statistics.pstdev([math.log(a) for a in adj]) if len(adj)>2 else 0.25)
    w_comp=0.55 if tier.startswith("same zone") else 0.35
    ppm=math.exp((1-w_comp)*math.log(h_ppm)+w_comp*math.log(comp_ppm))
    total=ppm*target['area']
    conf_sigma=math.sqrt(sigma**2*0.6+spread**2*0.4+(0 if tier.startswith("same zone") else 0.06**2))
    lo,hi=total*math.exp(-1.28*conf_sigma),total*math.exp(1.28*conf_sigma)  # ~80% interval
    grade="A" if conf_sigma<0.10 else "B" if conf_sigma<0.16 else "C" if conf_sigma<0.24 else "D — field visit advised"
    yld=TYPES[target['use']][1]
    factors=sorted(((NAMES[j],w[j]*x[j]) for j in range(len(x)) if x[j]!=0),
                   key=lambda t:-abs(t[1]))[:6]
    return dict(ppm=round(ppm),market_value_egp=round(total),interval_80=[round(lo),round(hi)],
        confidence_grade=grade,sigma_log=round(conf_sigma,3),hedonic_ppm=round(h_ppm),
        comparables_ppm=round(comp_ppm),comparables_tier=tier,n_comparables=len(comps),
        rental_monthly_egp=round(total*yld/12),gross_yield=yld,
        factors=[{"factor":a,"log_contribution":round(b,3)} for a,b in factors],
        comparables=[{"id":c.id,"zone":c.zone,"use":c.use,"area":c.area,"age":c.age,
          "list_ppm":c.ppm,"installment_years":c.installment_years,
          "cash_ppm_pv_adjusted":round(cash_ppm(c)),"source":c.source,"date":c.date} for c in comps],
        data_source="synthetic-seed42 (demo only)",data_date="2026-12-01")

def price_map(rows):
    out=[]
    for z in ZONES:
        for use in TYPES:
            pool=[cash_ppm(r) for r in rows if r.zone==z and r.use==use]
            if len(pool)>=5:
                out.append({"zone":z,"use":use,"n":len(pool),
                    "avg_cash_egp_m2":round(statistics.mean(pool)),
                    "median_cash_egp_m2":round(statistics.median(pool))})
    return out

def selftest(rows):
    train_rows,test=rows[::2],rows[1::2]  # deterministic split
    w,sig=train(train_rows); errs=[]
    for r in test[:300]:
        v=valuate(train_rows,w,sig,dict(zone=r.zone,use=r.use,area=r.area,age=r.age,floor=r.floor,
            finish=r.finish,dist_metro_km=r.dist_metro_km,dist_school_km=r.dist_school_km))
        errs.append(abs(v['ppm']-cash_ppm(r))/cash_ppm(r))
    return {"holdout_n":len(errs),"MedAPE_%":round(100*statistics.median(errs),1),
            "within_15_%":round(100*sum(e<=.15 for e in errs)/len(errs),1),
            "note":"synthetic holdout — sanity check only, not real-world accuracy"}

def main():
    ap=argparse.ArgumentParser(description="QIMA valuation demo (synthetic data)")
    ap.add_argument("--zone",default="New Cairo (التجمع)",choices=list(ZONES))
    ap.add_argument("--use",default="residential",choices=list(TYPES))
    ap.add_argument("--area",type=float,default=150); ap.add_argument("--age",type=float,default=5)
    ap.add_argument("--floor",type=int,default=3); ap.add_argument("--finish",default="finished",choices=list(FINISH))
    ap.add_argument("--metro",type=float,default=1.2); ap.add_argument("--school",type=float,default=0.8)
    ap.add_argument("--html",action="store_true",help="write report.html")
    ap.add_argument("--selftest",action="store_true"); ap.add_argument("--export-csv",action="store_true")
    a=ap.parse_args()
    rows=gen(); w,sig=train(rows)
    target=dict(zone=a.zone,use=a.use,area=a.area,age=a.age,floor=a.floor,finish=a.finish,
                dist_metro_km=a.metro,dist_school_km=a.school)
    v=valuate(rows,w,sig,target); pm=price_map(rows)
    print("="*72); print("قيمة QIMA — تقدير استرشادي | Indicative valuation (SYNTHETIC demo data)")
    print(f"Subject: {a.area:g} m2 {a.use} in {a.zone}, age {a.age:g}y, {a.finish}, floor {a.floor}")
    print(f"Market value : {v['market_value_egp']:,} EGP  ({v['ppm']:,} EGP/m2 cash-equivalent)")
    print(f"80% interval : {v['interval_80'][0]:,} – {v['interval_80'][1]:,} EGP | Confidence {v['confidence_grade']} (sigma {v['sigma_log']})")
    print(f"Rental value : {v['rental_monthly_egp']:,} EGP/month (gross yield {v['gross_yield']:.1%})")
    print(f"Blend: hedonic {v['hedonic_ppm']:,} + comparables {v['comparables_ppm']:,} EGP/m2 | tier: {v['comparables_tier']} (n={v['n_comparables']})")
    print(f"Source/date  : {v['data_source']} / {v['data_date']}")
    print("\nTop factors (log contribution):")
    for f in v['factors']: print(f"  {f['factor']:34s} {f['log_contribution']:+.3f}")
    print("\nComparables (installment list prices converted to present value):")
    for c in v['comparables']:
        print(f"  #{c['id']:<5} {c['zone'][:28]:30s} {c['area']:>5g}m2 age{c['age']:>4g} list {c['list_ppm']:>7,} "
              f"({c['installment_years']}y) -> cash {c['cash_ppm_pv_adjusted']:>7,} EGP/m2 [{c['source']} {c['date']}]")
    print("\nPrice map — homogeneous zones, avg cash EGP/m2 by use (n>=5):")
    hdr=["zone"]+list(TYPES); print("  "+" | ".join(f"{h[:22]:22s}" for h in hdr))
    for z in ZONES:
        cells=[z[:22]]+[ (f"{next((p['avg_cash_egp_m2'] for p in pm if p['zone']==z and p['use']==u),0):,}"
                          if any(p['zone']==z and p['use']==u for p in pm) else "—") for u in TYPES]
        print("  "+" | ".join(f"{c:22s}" for c in cells))
    print(f"\nInstallment PV check: 8y plan factor = {pv_factor(8):.3f} (nominal 100 -> PV {100*pv_factor(8):.1f})")
    if a.selftest: print("SELFTEST:",json.dumps(selftest(rows),ensure_ascii=False))
    if a.export_csv:
        with open("listings_synthetic.csv","w",newline="",encoding="utf-8") as fh:
            wr=csv.DictWriter(fh,fieldnames=list(asdict(rows[0]))); wr.writeheader()
            for r in rows: wr.writerow(asdict(r))
        print("Wrote listings_synthetic.csv (SYNTHETIC)")
    if a.html:
        rows_html="".join(f"<tr><td>{html.escape(p['zone'])}</td><td>{p['use']}</td><td>{p['n']}</td>"
                           f"<td>{p['avg_cash_egp_m2']:,}</td><td>{p['median_cash_egp_m2']:,}</td></tr>" for p in pm)
        comp_html="".join(f"<tr><td>#{c['id']}</td><td>{html.escape(c['zone'])}</td><td>{c['area']:g}</td>"
            f"<td>{c['list_ppm']:,}</td><td>{c['installment_years']}y</td><td>{c['cash_ppm_pv_adjusted']:,}</td></tr>" for c in v['comparables'])
        doc=f"""<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>قيمة QIMA</title>
<style>body{{font-family:system-ui;margin:2rem;background:#0b1220;color:#e8eefc}}table{{border-collapse:collapse;margin:1rem 0}}
td,th{{border:1px solid #345;padding:.4rem .7rem}}.big{{font-size:2rem;color:#ffd166}}</style>
<h1>قيمة QIMA — تقدير استرشادي (بيانات تجريبية اصطناعية)</h1>
<p>{a.area:g} م² {a.use} — {html.escape(a.zone)}</p>
<p class="big">{v['market_value_egp']:,} ج.م ({v['ppm']:,} ج.م/م²)</p>
<p>نطاق 80%: {v['interval_80'][0]:,} – {v['interval_80'][1]:,} | الثقة {v['confidence_grade']} |
الإيجار الشهري التقديري {v['rental_monthly_egp']:,} ج.م | المصدر {v['data_source']} {v['data_date']}</p>
<h2>المقارنات (بعد تحويل التقسيط لقيمة حالية)</h2><table><tr><th>#</th><th>المنطقة</th><th>م²</th><th>سعر القائمة/م²</th><th>تقسيط</th><th>نقدي/م²</th></tr>{comp_html}</table>
<h2>خريطة الأسعار — متوسط ج.م/م² نقدي</h2><table><tr><th>المنطقة</th><th>الاستخدام</th><th>n</th><th>متوسط</th><th>وسيط</th></tr>{rows_html}</table></html>"""
        open("report.html","w",encoding="utf-8").write(doc); print("Wrote report.html")
    return 0
if __name__=="__main__": sys.exit(main())
