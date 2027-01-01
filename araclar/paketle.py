#!/usr/bin/env python3
"""veri/mahalleler.csv + veri/arastirma/*.json -> veri/ilceler.csv, data/veri.js, data/geo.js

Gerektirir: pandas, numpy; npm paketi mapshaper (MAPSHAPER ortam değişkeni ya da PATH)."""
import json, math, os, re, subprocess, sys
from pathlib import Path
import numpy as np
import pandas as pd
KOK = Path(__file__).resolve().parent.parent
HAM = KOK / "ham"
sys.path.insert(0, str(KOK / "araclar"))
D = pd.read_csv(KOK / "veri/mahalleler.csv", encoding="utf-8-sig")
def ar(ad):
    p = KOK / f"veri/arastirma/{ad}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
konut, demo, baglam = ar("konut"), ar("demografi"), ar("baglam")
def sade(s):
    s = (s or "").replace("İ", "i").replace("I", "ı").lower().replace("i̇", "i")
    for a, b in zip("çğıöşüâîû", "cgiosuaiu"): s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\b(mahallesi|mah)\b\.?", "", s))

# --- türetilmiş mahalle göstergeleri -----------------------------------------------------------
v = D.nufus.where(D.nufus >= 500)
D["durak_km2"] = (D.durak / D.alan_km2).round(1)
D["canli_km2"] = ((D.yeme + D.kafe + D.bar + D.kultur) / D.alan_km2).round(1)
D["gunluk_10bin"] = ((D.eczane + D.market) / v * 1e4).round(1)
D["saglik_10bin"] = ((D.eczane + D.klinik + D.hastane) / v * 1e4).round(1)
D["egitim_fark"] = (D.egitim - D.egitim_kadin).round(2)
D["yesil_alan"] = (D.orman_oran + D.park_oran).clip(upper=100).round(1)

# --- mahalle konut fiyatı (TL olarak yayımlanmış Endeksa değerleri) ------------------------------
D["satis_m2"] = np.nan; D["kira_m2"] = np.nan; D["fiyat_ay"] = None
ix = {(sade(r.ilce), sade(r.ad)): i for i, r in D.iterrows()}
kayip = []
for m in konut.get("mahalle", []):
    i = ix.get((sade(m["ilce"]), sade(m["mahalle"])))
    if i is None:
        kayip.append((m["ilce"], m["mahalle"])); continue
    for k in ("satis_m2", "kira_m2"):
        if m.get(k): D.loc[i, k] = m[k]; D.loc[i, "fiyat_ay"] = m["ay"]
print("fiyatı eşleşmeyen mahalle:", kayip)

# --- demografik tip: k-ortalamalar (k=6), 5 değişken, sabit tohum ---------------------------------
X = D[D.ortanca_yas.notna()]
F = pd.DataFrame({"yas": X.ortanca_yas, "hane": X.hane.clip(1.8, 4.8), "eg": X.egitim, "uni": X.universite, "yog": np.log(X.yogunluk.clip(200))})
Z = ((F - F.mean()) / F.std()).values * np.array([1, 1, .8, .8, .7])
def kort(tohum, k=6):
    r = np.random.default_rng(tohum); c = Z[[r.integers(len(Z))]]
    while len(c) < k:
        d = ((Z[:, None] - c) ** 2).sum(2).min(1); c = np.vstack([c, Z[r.choice(len(Z), p=d / d.sum())]])
    for _ in range(200):
        l = ((Z[:, None] - c) ** 2).sum(2).argmin(1); n = np.array([Z[l == i].mean(0) for i in range(k)])
        if np.allclose(n, c): break
        c = n
    return ((Z - c[l]) ** 2).sum(), l
_, l = min((kort(s) for s in range(60)), key=lambda t: t[0])
g = X.assign(t=l).groupby("t").agg(yas=("ortanca_yas", "median"), yog=("yogunluk", "median"), uni=("universite", "median"))
cep = g.yog.idxmin(); sira = [*g.drop(cep).sort_values("yas").index, cep]  # gençten yaşlıya, en sonda seyrek çeper
D["tip"] = pd.Series([sira.index(t) for t in l], index=X.index)

# --- ilçe tablosu ---------------------------------------------------------------------------------------
OFIS = demo.get("ilce", {}); KI = konut.get("ilce", {}); BI = baglam.get("ilce", {})
def al(d, *ks):
    for k in ks:
        if isinstance(d, dict) and d.get(k) is not None: return d[k]
def wm(x, k):
    y = x[x[k].notna() & x.nufus.notna()]
    return round(float((y[k] * y.nufus).sum() / y.nufus.sum()), 2) if len(y) else None
R = []
for il, x in D.groupby("ilce"):
    o, kn = OFIS.get(il, {}), KI.get(il, {})
    top = lambda k: int(x[k].sum())
    alan = float(x.alan_km2.sum()); n25 = al(o, "pop2025") or top("nufus"); n19 = top("n2019")
    w = x[x.hane.notna()]; h = {}
    h.update(ilce=il, yaka=x.yaka.iloc[0], mahalle=int((x.tur == "mahalle").sum()), alan_km2=round(alan, 1),
        nufus=n25, nufus_yili=2025, n2018=top("n2018"), n2019=n19, n2020=al(o, "pop2020"), n2023=top("n2023"), n2024=al(o, "pop2024"), n2025=n25,
        yogunluk=round(n25 / alan), buyume_19=round((n25 / n19 - 1) * 100, 1),
        buyume_yil=round((n25 / o["pop2024"] - 1) * 100, 1) if al(o, "pop2024") else None,
        hane=round(w.nufus.sum() / (w.nufus / w.hane).sum(), 2))
    for k in "ortanca_yas egitim egitim_kadin universite konut_kira_5y konut_satis_5y yesil_kisi yesil_erisim rayli_erisim okul_devlet okul_ozel endeks rayli_km metrobus_km egitim_fark".split(): h[k] = wm(x, k)
    yk = x[x.nufus.notna()]; h["rayli_1km"] = round(float(yk[yk.rayli_km <= 1].nufus.sum() / yk.nufus.sum() * 100), 1)
    for k in "d_cokagir d_agir d_orta d_hafif d_can d_agiryarali d_barinma eczane hastane klinik okul market yeme kafe bar kultur kutuphane park spor durak".split(): h[k] = top(k)
    h["d_agir_1000"] = round((h["d_cokagir"] + h["d_agir"]) / n19 * 1000, 2)
    h["d_can_1000"] = round(h["d_can"] / n19 * 1000, 2); h["d_barinma_1000"] = round(h["d_barinma"] / n19 * 1000, 1)
    h["orman_oran"] = round(float((x.orman_oran * x.alan_km2).sum() / alan), 1); h["park_oran"] = round(float((x.park_oran * x.alan_km2).sum() / alan), 1)
    h["yesil_alan"] = round(h["orman_oran"] + h["park_oran"], 1)
    h["durak_km2"] = round(h["durak"] / alan, 1); h["canli_km2"] = round((h["yeme"] + h["kafe"] + h["bar"] + h["kultur"]) / alan, 1)
    h["gunluk_10bin"] = round((h["eczane"] + h["market"]) / n25 * 1e4, 1); h["saglik_10bin"] = round((h["eczane"] + h["klinik"] + h["hastane"]) / n25 * 1e4, 1)
    t = kn.get("turetilmis", {})
    h["satis_m2"] = al(kn, "satis_m2") or t.get("satis_m2"); h["kira_m2"] = al(kn, "kira_m2") or t.get("kira_m2")
    h["satis_yillik"] = al(kn, "yillik_satis_pct") or t.get("yillik_satis_pct"); h["amortisman"] = kn.get("amortisman_yil")
    for k, a in dict(erkek="male2025", kadin="female2025", yas0_14="share_0_14_2023", yas15_64="share_15_64_2023", yas65="share_65p_2023", dogum="births_2025",
                     dogum_bin="births_per_1000_2025_derived", koken="top_origin_province_2025", koken_sayi="top_origin_count_2025", sege_tr="sege2022_rank_tr", sege_ist="sege2022_rank_istanbul").items(): h[k] = o.get(a)
    R.append(h)
I = pd.DataFrame(R); I.to_csv(KOK / "veri/ilceler.csv", index=False, encoding="utf-8-sig")
# mahalle fiyatı yoksa bulucu için ilçe değeri kullanılır (arayüz bunu belirtir)
D.to_csv(KOK / "veri/mahalleler.csv", index=False, encoding="utf-8-sig")

# --- data/veri.js ------------------------------------------------------------------------------------------
def tablo(df):
    def t(x):
        if x is None or (isinstance(x, float) and math.isnan(x)) or x is pd.NA: return None
        if isinstance(x, (np.integer,)): return int(x)
        if isinstance(x, (float, np.floating)): return int(x) if float(x).is_integer() else float(x)
        return x
    return {"s": list(df.columns), "r": [[t(x) for x in r] for r in df.itertuples(index=False, name=None)]}
ray = json.loads((HAM / "rayli.json").read_text(encoding="utf-8"))
for h in ray["hatlar"]: h["c"] = [[round(x, 4), round(y, 4)] for x, y in h["c"]]
json_ = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
V = {"tarih": "2027-01-01", "mahalle": tablo(D.drop(columns=["uavt", "n2017", "d_hafif", "d_agiryarali"])), "ilce": tablo(I),
     "istanbul": {"demografi": demo.get("istanbul", {}), "konut": konut.get("istanbul", {})},
     "baglam": BI, "raylihat": baglam.get("rayli", {}), "deprem": baglam.get("deprem", {}), "rayli": ray,
     "kaynaklar": [{k: x.get(k) for k in ("id", "title", "url")} for x in baglam.get("sources", [])]}
(KOK / "data/veri.js").write_text("window.VERI=" + json_(V) + ";\n", encoding="utf-8")

# --- data/geo.js ---------------------------------------------------------------------------------------------
ms = os.environ.get("MAPSHAPER", "mapshaper"); cik = HAM / "geo_topo.json"
subprocess.run([ms, str(HAM / "mahalle_geo.json"), "-rename-layers", "m", "-snap", "-simplify", "weighted", "12%", "keep-shapes", "-clean",
                "-dissolve2", "ilce", "+", "name=i", "-o", "format=topojson", "quantization=80000", "target=*", str(cik)], check=True, capture_output=True)
(KOK / "data/geo.js").write_text("window.GEO=" + json_(json.loads(cik.read_text())) + ";\n", encoding="utf-8")
print(len(D), "mahalle,", len(I), "ilçe; veri.js", (KOK / "data/veri.js").stat().st_size // 1024, "KB, geo.js", (KOK / "data/geo.js").stat().st_size // 1024, "KB")
print(X.assign(tip=D.tip).groupby("tip")[["ortanca_yas", "hane", "universite", "yogunluk", "buyume_19", "nufus"]].median().round(1)); print(D.tip.value_counts().sort_index().tolist())
