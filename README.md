# İstanbul semt analizi

İstanbul'un 39 ilçesi ve 961 mahallesi için nüfus, yaş, hane, eğitim, deprem, ulaşım, yeşil alan ve konut verisi.

**Site:** https://akadirsanli.github.io/istanbulsemtanalizi/

- **Harita:** 25 gösterge, mahalle ve ilçe düzeyi, raylı sistem katmanı
- **Demografi:** nüfus hareketi, yaş piramitleri, hane tipleri, eğitim farkı, altı mahalle tipi
- **Mahalle bul:** sekiz ölçüte verdiğiniz ağırlıklarla sıralama
- **Karşılaştır:** dört mahalle veya ilçe yan yana, paylaşılabilir bağlantı
- **Profiller:** her mahalle ve ilçe için ayrı sayfa (`#/mahalle/40521`, `#/ilce/kadikoy`)
- **Veri:** [`veri/mahalleler.csv`](veri/mahalleler.csv), [`veri/ilceler.csv`](veri/ilceler.csv)

Veriler 1 Ocak 2027'de yayımda olan son sürümlerdir (nüfus: TÜİK ADNKS, 31.12.2025). Kaynaklar, yıllar ve sınırlamalar sitedeki **Kaynaklar** sayfasında.

## Yapı

Derleme adımı yok; `index.html` doğrudan açılır. Harita altlığı için internet gerekir.

| Klasör | İçerik |
|---|---|
| `js/`, `css/` | arayüz |
| `data/` | sitenin okuduğu paketler (`araclar/paketle.py` üretir) |
| `veri/` | açık CSV'ler, TÜİK MEDAS dökümleri (`veri/tuik/`) ve kaynaklı araştırma notları |
| `araclar/` | veri hattı |
| `vendor/` | MapLibre GL JS 5, topojson-client, yazı tipleri |

## Veriyi yenilemek

```bash
bash araclar/kaynaklari_indir.sh
```
```bash
pip install pandas xlrd numpy shapely && npm i -g mapshaper
```
```bash
python3 araclar/mahalle_olustur.py && python3 araclar/paketle.py
```

## Lisans ve atıf

OpenStreetMap'ten türetilen veriler ODbL 1.0 kapsamındadır, © OpenStreetMap katkıda bulunanlar. Diğer veriler TÜİK, İBB, Boğaziçi Üniversitesi KRDAE, Mahallem İstanbul (İÜ, TÜBİTAK 124K084) ve Endeksa kaynaklıdır; hakları yayımlayan kurumlara aittir.
