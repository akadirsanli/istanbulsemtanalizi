#!/usr/bin/env python3
"""Ham kaynakları UAVT mahalle koduyla birleştirir -> veri/mahalleler.csv, ham/mahalle_geo.json, ham/rayli.json

Kural: eksik değer boş kalır, tahminle doldurulmaz. Kaynakta yer tutucu olduğu anlaşılan
değerler (SafeNode'da 0 ve tam 1000) yok sayılır; o mahallede en son gerçek yıl kullanılır.
"""
import collections, csv, json, math, re, statistics
from pathlib import Path
import pandas as pd
from shapely import STRtree, make_valid
from shapely.geometry import Point, Polygon, mapping, shape
from shapely.ops import unary_union

KOK = Path(__file__).resolve().parent.parent
HAM = KOK / "ham"
KX, KY = 111.320 * math.cos(math.radians(41.05)), 111.13  # derece -> km (İstanbul enlemi)

def sade(s):
    s = (s or "").replace("İ", "i").replace("I", "ı").lower().replace("i̇", "i")
    for a, b in zip("çğıöşüâîû", "cgiosuaiu"):
        s = s.replace(a, b)
    s = re.sub(r"\b(mahallesi|mah|mh|koyu|koy)\b\.?", "", s)
    return re.sub(r"[^a-z0-9]", "", s)

def ilce_sade(s):
    n = sade(s)
    return "eyupsultan" if n == "eyup" else n

def oku(p):
    return json.loads((HAM / p).read_text(encoding="utf-8"))

def km2(g):
    return g.area * KX * KY

def uzaklik(a, b):
    return math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY)

# --- 1) TÜİK ADNKS 2017-2019 (mahalle, UAVT kodlu) -------------------------------------------
tuik, yil = {}, None
for a, b, c in pd.read_excel(HAM / "tuik_2017_2019/tuik_data.xls", header=None).itertuples(index=False):
    if pd.notna(a) and str(a).strip()[:4].isdigit():
        yil = int(str(a).strip()[:4])
    m = re.match(r"İstanbul\((.+?)/(.+?)/(.+)\)-(\d+)", str(b))
    if m:
        tuik.setdefault(int(m[4]), {"ilce": m[1], "ad": m[3]})[yil] = int(c)

# --- 2) İBB-KRDAE 7,5 senaryosu ----------------------------------------------------------------
deprem = {}
for r in csv.DictReader(open(HAM / "deprem/deprem-senaryosu-analiz-sonuclar.csv", encoding="cp1254"), delimiter=";"):
    deprem[int(r["mahalle_koy_uavt"])] = r

# --- 3) Mahallem İstanbul (İÜ / TÜBİTAK 124K084) -------------------------------------------------
html = (HAM / "mahallem/index.html").read_text(encoding="utf-8")
mahallem = {r["id"]: r for r in json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>', html, re.S)[1])["rec"]}

# --- 4) Sınırlar + UAVT eşleştirme ----------------------------------------------------------------
ad2uavt = {(ilce_sade(t["ilce"]), sade(t["ad"])): i for i, t in tuik.items()}
for i, r in deprem.items():
    ad2uavt.setdefault((ilce_sade(r["ilce_adi"]), sade(r["mahalle_adi"])), i)
ua = oku("uavt_sinir/mahalle_sinir.json")["features"]
ua_g = [make_valid(shape(f["geometry"])) for f in ua]
ua_t = STRtree(ua_g)
ua_2023 = {}
for f in ua:
    p = f["properties"]
    v = str(p["2023 Nüfus"] or "").replace(".", "")
    if p["MAH UAVT"] != "0" and v.isdigit():
        ua_2023[int(p["MAH UAVT"])] = int(v)

# 2019 listesinde olmayan yeni mahalleler (kod: Mahallem İstanbul)
YENI = {("Esenler", "15 Temmuz"): 317396, ("Eyüpsultan", "5. Levent"): 116251}
M = []
for f in oku("ist34.geojson")["features"]:
    p, g = f["properties"], make_valid(shape(f["geometry"]))
    ilce = "Gaziosmanpaşa" if "Osman" in p["district_name"] else p["district_name"]
    ad, tur = p["name"], "mahalle"
    if re.search(r"OSB|osb|\bSB\b|Askeri Bölge", ad):
        tur = "ozel"  # organize sanayi / askeri bölge: konut alanı değil
    uid = None
    if tur == "mahalle":
        uid = ad2uavt.get((ilce_sade(ilce), sade(ad)))
        if uid is None:
            oran, j = max((g.intersection(ua_g[j]).area / g.union(ua_g[j]).area, j) for j in ua_t.query(g))
            if oran > 0.6 and ua[j]["properties"]["MAH UAVT"] != "0":
                uid = int(ua[j]["properties"]["MAH UAVT"])
    uid = YENI.get((ilce, ad), uid)
    if uid in mahallem:
        ad = mahallem[uid]["n"]
    ad = {"Değitmenköy Fevzipaşa": "Değirmenköy Fevzipaşa", "Tepeoren İTOSB": "Tepeören İTOSB", "Küçükçekmece İkitelliosb": "İkitelli OSB", "Beylikdüzüosb": "Beylikdüzü OSB"}.get(ad, ad)
    M.append({"uavt": uid, "ilce": ilce, "ad": ad, "ham_ad": p["name"], "tur": tur, "g": g, "alan": km2(g)})
by = {m["uavt"]: m for m in M if m["uavt"]}
assert len(by) == sum(1 for m in M if m["uavt"]), "çift UAVT"

# --- 5) ADNKS 2025 (SafeNode derlemesi) ---------------------------------------------------------
p25 = {}
for f in oku("safenode/data/mahalle_snas.json")["features"]:
    p = f["properties"]
    k = (ilce_sade(p["ilce"]), sade(p["mahalle"].replace("19.May", "19 MAYIS")))
    i = ad2uavt.get(k) or {("sariyer", "sariyermerkez"): 40671}.get(k)
    if i is None:
        i = next((m["uavt"] for m in M if ilce_sade(m["ilce"]) == k[0] and sade(m["ham_ad"]) == k[1]), None)
    if i is None and k == ("bagcilar", "evren"):
        i = next(m["uavt"] for m in M if m["ilce"] == "Bağcılar" and m["ham_ad"] == "15 Temmuz")
    if p["nufus_gercek"] not in (0, 1000):  # yer tutucular
        assert i is not None, p
        p25[i] = p["nufus_gercek"]

# --- 6) OSM yerleri (TurkMaps, tüm il, 24.10.2026) ------------------------------------------------
Y = oku("turkmaps/transit_data/places-istanbul.json")
tipler, la, lo = Y["types"], 0, 0
g_all = [m["g"] for m in M]
agac = STRtree(g_all)
GRUP = {"restaurant": "yeme", "fast_food": "yeme", "cafe": "kafe", "bar": "bar", "pharmacy": "eczane", "hospital": "hastane",
        "clinic": "klinik", "school": "okul", "supermarket": "market", "park": "park", "garden": "park", "museum": "kultur",
        "gallery": "kultur", "cinema": "kultur", "theatre": "kultur", "library": "kutuphane", "sports": "spor", "stadium": "spor",
        "bank": "banka", "mall": None, "mosque": "ibadet", "church": "ibadet", "synagogue": "ibadet", "worship": "ibadet"}
pts, tps = [], []
for t, a, b in zip(Y["t"], Y["la"], Y["lo"]):  # delta kodlu
    la += a; lo += b
    pts.append(Point(lo / 1e5, la / 1e5)); tps.append(tipler[t])
say = [collections.Counter() for _ in M]
yerlesik = [[] for _ in M]
for ip, im in zip(*agac.query(pts, predicate="within")):
    t = tps[ip]
    if GRUP.get(t): say[im][GRUP[t]] += 1
    if t in ("street", "shop", "supermarket", "pharmacy", "school", "mosque", "cafe", "restaurant"):
        yerlesik[im].append((pts[ip].x, pts[ip].y))

# --- 7) Otobüs durakları (İETT GTFS) -----------------------------------------------------------------
durak = {}
for h in oku("turkmaps/transit_data/bus-data-istanbul.json")["graph"]:
    for s in h["stops"]:
        durak.setdefault((round(s[0], 4), round(s[1], 4)), set()).add(h["ref"])
dk = list(durak)
dur_say, dur_hat = collections.Counter(), collections.defaultdict(set)
for ip, im in zip(*agac.query([Point(b, a) for a, b in dk], predicate="within")):
    dur_say[im] += 1; dur_hat[im] |= durak[dk[ip]]

# --- 8) Raylı sistem + metrobüs istasyonları ---------------------------------------------------------
W = oku("walkshed/docs/meta.json")
ist = [{"ad": s["name"], "hat": s["line"], "mod": s["mode"], "x": s["lon"], "y": s["lat"]} for s in W["stations"]
       if s["mode"] not in ("heritage_tram", "cable_car")]
m12 = oku("turkmaps/transit_data/m12-line.json")[0]
ist += [{"ad": s["name"], "hat": "M12", "mod": "subway", "x": s["lng"], "y": s["lat"]} for s in m12["stations"]]
hatlar = [{"hat": l["line"], "ad": l["name"], "mod": l["mode"], "km": l["length_km"], "ist": l["station_count"], "c": l["coords"]} for l in W["lines"]]
hatlar.append({"hat": "M12", "ad": "60. Yıl Parkı – Kazım Karabekir", "mod": "subway", "km": None, "ist": len(m12["stations"]),
               "c": [[x, y] for y, x in m12["paths"][0]], "yeni": "2026-12-19"})
rayli = [s for s in ist if s["mod"] != "brt"]
metrobus = [s for s in ist if s["mod"] == "brt"]

# --- 9) Orman / park alanı (OSM arazi kullanımı) -----------------------------------------------------
L = oku("turkmaps/transit_data/landuse-istanbul.json")
yesil = {"forest": [], "park": []}
for sinif, _, halkalar in L["p"]:
    c = L["classes"][sinif]
    if c not in yesil: continue
    hs = []
    for h in (halkalar if isinstance(halkalar[0], list) else [halkalar]):
        y, x = h[0], h[1]; r = [(x / 1e5, y / 1e5)]
        for i in range(2, len(h) - 1, 2):
            y += h[i]; x += h[i + 1]; r.append((x / 1e5, y / 1e5))
        if len(r) >= 4: hs.append(r)
    if hs: yesil[c].append(make_valid(Polygon(hs[0], hs[1:])))
yt = {c: STRtree(v) for c, v in yesil.items()}

# --- birleştir -------------------------------------------------------------------------------------------
SUTUN = ("id uavt ilce ad tur yaka alan_km2 x y n2017 n2018 n2019 n2023 n2024 n2025 nufus nufus_yili yogunluk buyume_19 buyume_yil "
         "ortanca_yas hane egitim egitim_kadin universite konut_kira_5y konut_satis_5y yesil_kisi yesil_erisim rayli_erisim okul_devlet okul_ozel "
         "endeks kume " + " ".join("b%d" % i for i in range(11)) +
         " d_cokagir d_agir d_orta d_hafif d_can d_agiryarali d_barinma d_agir_1000 d_can_1000 d_barinma_1000 "
         "rayli_km rayli_ad rayli_hat metrobus_km durak hat orman_oran park_oran "
         "eczane hastane klinik okul market yeme kafe bar kultur kutuphane park spor").split()
yaka = {r["i"]: r["y"] for r in mahallem.values()}
satir = []
for i, m in enumerate(M):
    u, R, Q = m["uavt"], mahallem.get(m["uavt"], {}), deprem.get(m["uavt"])
    T = tuik.get(u, {})
    n = {2017: T.get(2017), 2018: T.get(2018), 2019: T.get(2019), 2023: ua_2023.get(u), 2024: R.get("pop"), 2025: p25.get(u)}
    if m["ad"] == "Finanskent":  # 2024'te Saray ve Yenişehir ile birleşti; önceki yıllar karşılaştırılamaz
        n.update({2017: None, 2018: None, 2019: None, 2023: None})
    yillar = [y for y in n if n[y]]
    son = max(yillar) if yillar and m["tur"] == "mahalle" else None
    nuf = n[son] if son else None
    c = yerlesik[i]
    mk = (statistics.median(a for a, _ in c), statistics.median(b for _, b in c)) if len(c) >= 8 else None
    if mk is None or not m["g"].contains(Point(mk)):
        rp = m["g"].representative_point(); mk = (rp.x, rp.y)
    r0 = min(rayli, key=lambda s: uzaklik(mk, (s["x"], s["y"])))
    rk = uzaklik(mk, (r0["x"], r0["y"]))
    yakin = sorted({s["hat"] for s in rayli if uzaklik((s["x"], s["y"]), (r0["x"], r0["y"])) < 0.25})
    d = {"id": u or 900000 + i, "uavt": u, "ilce": m["ilce"], "ad": m["ad"], "tur": m["tur"], "yaka": yaka[m["ilce"]],
         "alan_km2": round(m["alan"], 3), "x": round(mk[0], 5), "y": round(mk[1], 5),
         **{f"n{y}": v for y, v in n.items()}, "nufus": nuf, "nufus_yili": son,
         "yogunluk": round(nuf / m["alan"]) if nuf else None,
         "buyume_19": round((nuf / n[2019] - 1) * 100, 1) if nuf and n[2019] and n[2019] >= 200 and son >= 2024 else None,
         "buyume_yil": round((n[2025] / n[2024] - 1) * 100, 1) if n[2025] and n[2024] else None,
         "ortanca_yas": R.get("age"), "hane": R.get("hh"), "egitim": R.get("ed"), "egitim_kadin": R.get("edf"), "universite": R.get("uni"),
         "konut_kira_5y": R.get("rent") or None, "konut_satis_5y": R.get("sale") or None,
         "yesil_kisi": R.get("gpc"), "yesil_erisim": R.get("gac"), "rayli_erisim": R.get("rail"), "okul_devlet": R.get("sd"), "okul_ozel": R.get("so"),
         "endeks": R.get("v"), "kume": R.get("k"), **{f"b{j}": (R["c"][j] if R else None) for j in range(11)},
         "rayli_km": round(rk, 2), "rayli_ad": r0["ad"], "rayli_hat": "/".join(yakin),
         "metrobus_km": round(min(uzaklik(mk, (s["x"], s["y"])) for s in metrobus), 2), "durak": dur_say[i], "hat": len(dur_hat[i])}
    if Q:
        q = lambda k: int(Q[k])
        agir = q("cok_agir_hasarli_bina_sayisi") + q("agir_hasarli_bina_sayisi")
        taban = n[2019] if n[2019] and n[2019] >= 500 else None  # senaryo nüfusuna en yakın yıl
        d |= {"d_cokagir": q("cok_agir_hasarli_bina_sayisi"), "d_agir": q("agir_hasarli_bina_sayisi"), "d_orta": q("orta_hasarli_bina_sayisi"),
              "d_hafif": q("hafif_hasarli_bina_sayisi"), "d_can": q("can_kaybi_sayisi"), "d_agiryarali": q("agir_yarali_sayisi"), "d_barinma": q("gecici_barinma"),
              "d_agir_1000": round(agir / taban * 1000, 2) if taban else None, "d_can_1000": round(q("can_kaybi_sayisi") / taban * 1000, 2) if taban else None,
              "d_barinma_1000": round(q("gecici_barinma") / taban * 1000, 1) if taban else None}
    for c_, k in (("forest", "orman_oran"), ("park", "park_oran")):
        js = yt[c_].query(m["g"])
        a = unary_union([yesil[c_][j].intersection(m["g"]) for j in js]).area if len(js) else 0
        d[k] = round(a / m["g"].area * 100, 1)
    for k in "eczane hastane klinik okul market yeme kafe bar kultur kutuphane park spor".split():
        d[k] = say[i][k]
    satir.append(d)
satir.sort(key=lambda d: (d["ilce"], d["ad"]))
with open(KOK / "veri/mahalleler.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, SUTUN, extrasaction="raise"); w.writeheader(); w.writerows(satir)
idler = {(d["ilce"], d["ad"]): d["id"] for d in satir}
json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": idler[m["ilce"], m["ad"]], "ilce": m["ilce"]},
          "geometry": mapping(m["g"])} for m in M]}, open(HAM / "mahalle_geo.json", "w"))
json.dump({"hatlar": hatlar, "istasyonlar": ist}, open(HAM / "rayli.json", "w"), ensure_ascii=False)
D = pd.DataFrame(satir)
print(len(D), "kayıt |", D.nufus.notna().sum(), "nüfuslu | toplam", int(D.nufus.sum()), "| 2025'li", D.n2025.notna().sum())
for k in SUTUN[9:]:
    v = pd.to_numeric(D[k], errors="coerce")
    if v.notna().any(): print(f"{k:16}{v.notna().sum():5}  min {v.min():>10}  med {v.median():>10}  max {v.max():>12}")
