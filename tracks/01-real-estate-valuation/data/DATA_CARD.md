# DATA_CARD — قيمة QIMA real data (retrieved 2026-12-14)

## 1. `egypt_real_estate_listings_1000.csv` (484 KB, 1,000 rows × 37 cols)
- **Source:** Hugging Face `elsiddik/egypt-real-estate-prices-compounds-2026`
  (https://huggingface.co/datasets/elsiddik/egypt-real-estate-prices-compounds-2026),
  last modified 2026-11-05. Underlying portals per dataset card: PropertyFinder
  Egypt (642), Nawy (270), Dubizzle Egypt/OLX (66), Aqarmap Egypt (22).
- **License:** **CC-BY-4.0** (dataset cardData, verified via HF API 2026-12-14).
  Attribution: elsiddik / HF dataset above; underlying asking-price facts belong
  to the portals — production use needs portal partnership/ToS review.
- **Freshness:** `scrapedAt` 2026-09-15 → 2026-11-05. All 1,000 are **sale asking
  prices** (not transactions, no rent rows) — the #1 limitation, stated everywhere.
- **Coverage:** Alexandria 166, New Cairo 130, North Coast 94, Sheikh Zayed 85,
  6th of October 84, New Capital 84, Cairo 83, Ain Sokhna 82, Red Sea 76,
  Mostakbal 61, Madinaty 52, Giza 3. Types: Apartment 572, Villa 126, Chalet 104,
  Townhouse 52, Commercial 26, Hotel Apartment 5, Medical 4, others.
  607 rows have lat/lon; 402+13 installment plans with down%/years on 343 rows.
- **Cleaning in prototype (documented, reproducible):** drop missing price/area,
  area <20 or >3,000 m², EGP/m² <8,000 or >400,000 (bait/outliers), exact
  near-duplicates (city+type+area+price). **850 usable, 150 dropped.**
- **Privacy:** no names/phones/emails in file; `url/agencyName/address` kept in raw
  file only, never shown in reports. PDPL 151/2020: facts only, no personal data.
- **Usage:** training/evaluation of `prototype/qima_real.py`, price map, comps.

## 2. `compound_benchmarks_egp_per_sqm.csv` (7.2 KB, 97 rows)
Same HF dataset/license. Per-compound median/avg EGP/m², listing count, avg down%,
avg installment years (12 cities). Usage: sanity anchors + compound priors.

## 3. `market_anchors_2026-12.csv` (17 rows, transcribed facts with URL+date)
Tarteel Index 2026-12-01 (868 priced projects; Egypt median 83,377 EGP/m² new,
median down 10%, median installment 8y), Touch It 2026-12-13 (10,935 units),
Ahlan Homes 2026-12-14 (by type incl. offices/retail), NUCA land offer prices
(New Cairo commercial/admin land 46,435 EGP/m²; Bayt Al-Watan residential land
25,800 EGP/m²), CAPMAS housing (212k units executed 2024/25, EGP 245.3bn;
~42m unit stock, 3.018m old-rent), Law 88/2025 national Property ID database
(CAPMAS-led). **License:** facts cited with attribution; do not republish
wholesale; verify NUCA/CAPMAS figures in primary sources before official use.

## 4. Attempted, failed honestly (2026-12-14)
OpenStreetMap Overpass amenity counts + World Bank Egypt indicators API both
timed out from this VM; **no numbers were invented to fill them.** Phase-2 plan:
OSMnx/Overpass (ODbL, attribution + share-alike on derived DB) for metro/school/
hospital distances; CAPMAS CPI for time index; CBE rates for PV discount rate.

## 5. Synthetic data — minimized & labelled
Old `prototype/qima.py` (seed-42 synthetic, 2,400 rows) is kept ONLY as a
mechanics reference and is clearly labelled SYNTHETIC. The demo that counts
(`qima_real.py`, presentation, concept notes) runs on the real data above.
No synthetic number is presented as a market fact anywhere in v2.

## 6. Known biases (say them before judges do)
Asking ≠ sale (developer list ≫ resale: Touch It New Cairo 91,800 vs 83,800);
installment inflation (our PV conversion: New Cairo median 83,333 list →
54,839 cash-equiv in-sample); compound/new-city skew (no rural, thin Delta/Upper
Egypt); duplicates/bait (cleaned, counted); no age/floor in source; rent absent.
