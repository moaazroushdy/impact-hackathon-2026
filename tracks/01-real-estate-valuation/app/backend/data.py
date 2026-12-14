"""QIMA data layer — real Egypt listings (CC-BY-4.0), documented cleaning.

Source: elsiddik/egypt-real-estate-prices-compounds-2026 (PropertyFinder/Nawy/
Aqarmap/Dubizzle asking prices, scraped 2026-09-15..2026-11-05). See
../../data/DATA_CARD.md. Asking != transaction: every output is indicative.
Installment list prices are converted to cash-equivalent present value before
training so a 10-year plan is never compared raw against a cash price.
"""
import csv
import math
import pathlib
from collections import Counter

TRACK = pathlib.Path(__file__).resolve().parents[2]
DATA = TRACK / "data" / "egypt_real_estate_listings_1000.csv"
BENCH = TRACK / "data" / "compound_benchmarks_egp_per_sqm.csv"
ANCHORS = TRACK / "data" / "market_anchors_2026-12.csv"
DISCOUNT_RATE = 0.18  # labelled assumption; CBE-rate feed = Phase 2


def pv_factor(years, down_pct, rate=DISCOUNT_RATE):
    """Present value of an installment list price (down + discounted annuity)."""
    if not years or years <= 0:
        return 1.0
    down = min(max((down_pct or 10.0) / 100.0, 0.0), 0.95)
    n = max(1, round(years * 12))
    r = rate / 12
    return down + ((1 - down) / n) * (1 - (1 + r) ** -n) / r


def _f(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def load_listings(rate=DISCOUNT_RATE):
    """Return (rows, dropped). Cleaning rules are identical to the v2 prototype
    so metrics stay comparable: drop missing price/area, area outside
    20..3000 m2, EGP/m2 outside 8k..400k (bait/outliers), exact near-dupes."""
    rows, dropped = [], 0
    with open(DATA, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            price, area = _f(r["priceEgp"]), _f(r["areaSqm"])
            if not price or not area or area < 20 or area > 3000:
                dropped += 1
                continue
            ppm = price / area
            if ppm < 8000 or ppm > 400000:
                dropped += 1
                continue
            years, down = _f(r["installmentYears"]), _f(r["downPaymentPercent"])
            is_inst = "nstallment" in (r["paymentMethod"] or "") or (years or 0) >= 2
            pv = pv_factor(years, down, rate) if is_inst and years else 1.0
            rows.append(dict(
                id=r["portalListingId"], portal=r["portal"], city=r["city"],
                district=r["district"] or "Unknown",
                compound=r["compoundName"] or "Unknown",
                ptype=r["propertyType"], area=area,
                bed=_f(r["bedrooms"]) or 0, bath=_f(r["bathrooms"]) or 0,
                finish=r["finishingStatus"] or "Unknown",
                completion=r["completionStatus"] or "Unknown",
                price=price, ppm_list=ppm, pv=pv, ppm_cash=ppm * pv,
                price_cash=price * pv, years=years or 0, down=down,
                lat=_f(r["latitude"]), lon=_f(r["longitude"]),
                scraped=(r["scrapedAt"] or "")[:10],
                seller=r["sellerType"] or "Unknown",
                developer=r["developerName"] or "Unknown",
                furnished=r["furnished"] or "Unknown",
                delivery=(r["deliveryDate"] or "")[:7],
                listed=(r["listedAt"] or "")[:10],
                verified=r["isVerified"] or "Unknown"))
    seen, ded = set(), []
    for r in rows:
        k = (r["city"], r["ptype"], round(r["area"]), round(r["price"]))
        if k in seen:
            dropped += 1
            continue
        seen.add(k)
        ded.append(r)
    for key, thr in (("district", 8), ("compound", 5), ("developer", 5)):
        c = Counter(r[key] for r in ded)
        for r in ded:
            r[key + "_g"] = r[key] if c[r[key]] >= thr else "Other"
    return ded, dropped


NUM_FEATURES = ["log_area", "area", "bed", "bath", "bed_per_100m2",
                "bath_per_bed", "years", "down", "pv", "months_delivery",
                "listing_age", "lat", "lon", "area_x_bed",
                "dist0", "dist1", "dist2", "dist3", "dist4", "dist5"]
CAT_FEATURES = ["city", "district_g", "compound_g", "ptype", "finish",
                "completion", "portal", "developer_g", "furnished",
                "seller", "verified"]
TE_COLS = ["compound_g", "district_g", "developer_g", "city"]
ANCHOR_POINTS = [(30.0444, 31.2357), (30.0074, 31.4913), (30.1219, 31.4056),
                 (29.9869, 31.4400), (31.2001, 29.9187), (30.0131, 31.2089)]


def _hav(lat, lon, a, b):
    if lat is None or lon is None:
        return float("nan")
    p = math.pi / 180
    h = (math.sin((a - lat) * p / 2) ** 2
         + math.cos(lat * p) * math.cos(a * p) * math.sin((lon - b) * p / 2) ** 2)
    return 2 * 6371 * math.asin(math.sqrt(h))


def _months_delivery(d):
    try:
        y, m = [int(v) for v in d[:7].split("-")]
        return (y - 2026) * 12 + (m - 11)
    except Exception:
        return float("nan")


def _listing_age(r):
    import datetime
    try:
        return (datetime.date.fromisoformat(r["scraped"])
                - datetime.date.fromisoformat(r["listed"])).days
    except Exception:
        return float("nan")


def te_maps(rows, y):
    """Smoothed target encoding from TRAIN rows only (leakage-safe)."""
    import numpy as np
    y = np.asarray(y, dtype=float)
    maps = {}
    for col in TE_COLS:
        groups = {}
        for r, v in zip(rows, y):
            groups.setdefault(r.get(col, "Other"), []).append(v)
        maps[col] = {k: (sum(v) + 10 * y.mean()) / (len(v) + 10)
                     for k, v in groups.items()}
        maps[col]["__global__"] = float(y.mean())
    return maps


def feature_frame(rows, maps=None):
    """Rows -> pandas DataFrame. NOTE: monthly installment / dealScore /
    pricePerSqm are deliberately excluded: derived from price = leakage."""
    import pandas as pd
    recs = []
    for r in rows:
        rec = dict(
            log_area=math.log(r["area"] / 150.0), area=r["area"], bed=r["bed"],
            bath=r["bath"], bed_per_100m2=r["bed"] / max(r["area"], 1) * 100,
            bath_per_bed=r["bath"] / max(r["bed"], 1),
            years=r.get("years") or 0,
            down=r.get("down") if r.get("down") is not None else float("nan"),
            pv=r.get("pv", 1.0),
            months_delivery=_months_delivery(r.get("delivery") or ""),
            listing_age=_listing_age(r),
            lat=r.get("lat") if r.get("lat") else float("nan"),
            lon=r.get("lon") if r.get("lon") else float("nan"),
            area_x_bed=r["area"] * r["bed"],
            **{c: r.get(c, "Other") for c in CAT_FEATURES})
        for i, (a, b) in enumerate(ANCHOR_POINTS):
            rec[f"dist{i}"] = _hav(r.get("lat"), r.get("lon"), a, b)
        recs.append(rec)
    cols = NUM_FEATURES + CAT_FEATURES
    df = pd.DataFrame(recs, columns=cols)
    if maps:
        for col, mp in maps.items():
            df[col + "_te"] = df[col].map(mp).fillna(mp["__global__"])
    for c in CAT_FEATURES:
        df[c] = df[c].astype("category")
    return df


def subject_row(city, ptype, area, bed, bath, finish, completion,
                district_g="Other", compound_g="Other",
                portal="PropertyFinder Egypt", developer_g="Other",
                furnished="Unknown", seller="Unknown", verified="Unknown",
                years=0, down=None, delivery="", lat=None, lon=None):
    pv = pv_factor(years, down) if years and years >= 2 else 1.0
    return dict(city=city, district_g=district_g, compound_g=compound_g,
                portal=portal, ptype=ptype, area=area, bed=bed, bath=bath,
                finish=finish, completion=completion,
                developer_g=developer_g, furnished=furnished, seller=seller,
                verified=verified, years=years or 0, down=down, pv=pv,
                delivery=delivery, listed="", scraped="", lat=lat, lon=lon)


def comp_distance(r, area, bed, ptype):
    return (abs(math.log(r["area"] / area)) + 0.25 * abs(r["bed"] - bed)
            + (0.0 if r["ptype"] == ptype else 0.5))


def comp_pool(rows, city, ptype):
    tiers = [("same city + type", [r for r in rows if r["city"] == city and r["ptype"] == ptype]),
             ("same city, any type", [r for r in rows if r["city"] == city]),
             ("all Egypt (widened)", list(rows))]
    return next((t, p) for t, p in tiers if len(p) >= 8)


def public_comp(c):
    return dict(id=c["id"], portal=c["portal"], city=c["city"],
                district=c["district"], compound=c["compound"], ptype=c["ptype"],
                area=c["area"], bed=c["bed"], bath=c["bath"],
                ppm_list=round(c["ppm_list"]), years=c["years"],
                pv=round(c["pv"], 3), ppm_cash=round(c["ppm_cash"]),
                price_cash=round(c["price_cash"]), scraped=c["scraped"],
                lat=c["lat"], lon=c["lon"])
