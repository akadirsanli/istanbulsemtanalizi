/* Veri modeli, biçimlendirme, gösterge tanımları, istatistik yardımcıları */
'use strict';
const ac = t => t.r.map(r => Object.fromEntries(t.s.map((s, i) => [s, r[i]])));
const MAH = ac(VERI.mahalle), ILC = ac(VERI.ilce);
const mahId = new Map(MAH.map(m => [m.id, m])), ilcAd = new Map(ILC.map(i => [i.ilce, i]));
const KONUTLU = MAH.filter(m => m.nufus >= 500);           // oran ve sıralamalarda taban
const nf = (v, d = 0) => v == null || Number.isNaN(v) ? '–' : v.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sade = s => String(s).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }[c]));
const isaret = (v, d = 1) => v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + '%' + nf(Math.abs(v), d);
const yuzde = (v, d = 0) => v == null ? '–' : '%' + nf(v, d);
const tl = v => v == null ? '–' : nf(v) + ' TL';
const ilSlug = s => sade(s);
const ilceSlug = new Map(ILC.map(i => [ilSlug(i.ilce), i.ilce]));
const topla = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];

/* Göstergeler. yon: 1 yüksek iyi, -1 düşük iyi, 0 yargısız. rampa: mavi | mercan | yesil | iki (ıraksak) */
const K = { adnks: 'TÜİK ADNKS', mi: 'Mahallem İstanbul (İÜ)', ibb: 'İBB–Kandilli 7,5 senaryosu', osm: 'OpenStreetMap', iett: 'İETT duraklar', end: 'Endeksa, Kasım 2026' };
const GOS = [
  { k: 'nufus', g: 'Nüfus', ad: 'Nüfus', b: 'kişi', f: v => nf(v), yon: 0, r: 'mavi', src: K.adnks, yil: '31.12.2025', ac: 'İkamet eden kişi sayısı.' },
  { k: 'yogunluk', g: 'Nüfus', ad: 'Nüfus yoğunluğu', b: 'kişi/km²', f: v => nf(v), yon: 0, r: 'mavi', src: K.adnks, yil: '2025', ac: 'Nüfus bölü mahalle yüzölçümü. Orman ve sanayi alanı geniş mahallelerde gerçek yerleşim yoğunluğu daha yüksektir.' },
  { k: 'buyume_10', g: 'Nüfus', ad: 'Nüfus değişimi, 2015’ten bu yana', kisa: 'Değişim 2015–2025', b: '', f: v => isaret(v), yon: 0, r: 'iki', kes: [-20, -10, -3, 5, 20, 50], src: K.adnks, yil: '2015–2025', ac: '31.12.2015 nüfusuna göre yüzde değişim. 2015’te 200 kişiden küçük olan ve sınırı değişen mahalleler dışarıda.' },
  { k: 'buyume_19', g: 'Nüfus', ad: 'Nüfus değişimi, 2019’dan bu yana', kisa: 'Değişim 2019–2025', b: '', f: v => isaret(v), yon: 0, r: 'iki', kes: [-15, -8, -3, 3, 10, 25], src: K.adnks, yil: '2019–2025', ac: '31.12.2019 nüfusuna göre yüzde değişim. 2019’da 200 kişiden küçük olan ve sınırı değişen mahalleler dışarıda.' },
  { k: 'buyume_yil', g: 'Nüfus', ad: 'Nüfus değişimi, son bir yıl', kisa: 'Değişim 2024–2025', b: '', f: v => isaret(v), yon: 0, r: 'iki', kes: [-4, -2, -.5, .5, 2, 5], src: K.adnks, yil: '2024–2025', ac: '31.12.2024 ile 31.12.2025 arasındaki yüzde değişim.' },
  { k: 'cocuk', g: 'Yaş ve hane', ad: 'Çocuk payı, 0–17 yaş', b: '', f: v => yuzde(v, 1), yon: 0, r: 'mavi', src: K.adnks, yil: '31.12.2025', ac: '18 yaşından küçüklerin nüfus içindeki payı. TÜİK’in mahalle düzeyinde yayımladığı tek yaş kırılımıdır ve bütün mahalleleri kapsar.' },
  { k: 'ortanca_yas', g: 'Yaş ve hane', ad: 'Ortanca yaş', b: 'yaş', f: v => nf(v, 1), yon: 0, r: 'mavi', src: K.mi, yil: '2024', ac: 'Nüfusun yarısının altında, yarısının üstünde kaldığı yaş.', ia: 'TÜİK 2025 yaş gruplarından hesaplanmış ortanca' },
  { k: 'hane', g: 'Yaş ve hane', ad: 'Ortalama hane büyüklüğü', b: 'kişi', f: v => nf(v, 2), yon: 0, r: 'mavi', src: K.mi, yil: '2024', ac: 'Bir hanede yaşayan ortalama kişi sayısı. Yurt ve kışla bulunan mahallelerde yapay biçimde yükselir; ilçe ve İstanbul değerleri TÜİK’in 2025 ortalamasıdır, mahallelerinkinden yüzde 4 kadar düşük çıkar.', ia: 'TÜİK, 2025' },
  { k: 'universite', g: 'Eğitim', ad: 'Üniversite mezunu oranı', b: '', f: v => yuzde(v), yon: 1, r: 'mavi', src: K.mi, yil: '2024', ac: 'Ön lisans ve üstü mezunların mahalle nüfusuna oranı.' },
  { k: 'egitim', g: 'Eğitim', ad: 'Ortalama eğitim süresi', b: 'yıl', f: v => nf(v, 1), yon: 1, r: 'mavi', src: K.mi, yil: '2024', ac: 'Kişi başına tamamlanan ortalama eğitim yılı.' },
  { k: 'egitim_fark', g: 'Eğitim', ad: 'Kadınların eğitim açığı', b: 'yıl', f: v => nf(v, 2), yon: -1, r: 'mercan', src: K.mi, yil: '2024', ac: 'Tüm nüfusun ortalama eğitim süresi eksi kadınların ortalama eğitim süresi.' },
  { k: 'd_agir_1000', g: 'Deprem', ad: 'Ağır hasarlı bina, 1.000 kişide', b: 'bina', f: v => nf(v, 1), yon: -1, r: 'mercan', src: K.ibb, yil: '2020', ac: '7,5 büyüklüğünde gece depremi senaryosunda ağır ve çok ağır hasar beklenen bina sayısı, 2019 nüfusuna oranla. Az katlı ve seyrek mahallelerde kişi başına bina fazla olduğu için oran yükselir.' },
  { k: 'd_can_1000', g: 'Deprem', ad: 'Can kaybı tahmini, 1.000 kişide', b: 'kişi', f: v => nf(v, 2), yon: -1, r: 'mercan', src: K.ibb, yil: '2020', ac: 'Aynı senaryodaki can kaybı tahmininin 2019 nüfusuna oranı. Kesin öngörü değil, modelin beklenen değeridir.' },
  { k: 'd_barinma_1000', g: 'Deprem', ad: 'Geçici barınma ihtiyacı, 1.000 kişide', b: 'hane', f: v => nf(v), yon: -1, r: 'mercan', src: K.ibb, yil: '2020', ac: 'Senaryoda geçici barınmaya ihtiyaç duyması beklenen hane sayısı, 1.000 kişi başına.' },
  { k: 'rayli_km', g: 'Ulaşım', ad: 'En yakın raylı istasyona uzaklık', b: 'km', f: v => nf(v, 1), yon: -1, r: 'mavi', ters: 1, src: K.osm, yil: 'Aralık 2026', ac: 'Mahallenin yerleşik merkezinden en yakın metro, Marmaray, tramvay veya füniküler istasyonuna kuş uçuşu uzaklık. 19 Aralık 2026’da açılan M12 dahildir.', ia: 'nüfus ağırlıklı ortalama' },
  { k: 'metrobus_km', g: 'Ulaşım', ad: 'Metrobüse uzaklık', b: 'km', f: v => nf(v, 1), yon: -1, r: 'mavi', ters: 1, src: K.osm, yil: '2026', ac: 'Yerleşik merkezden en yakın metrobüs durağına kuş uçuşu uzaklık.', ia: 'nüfus ağırlıklı ortalama' },
  { k: 'durak_km2', g: 'Ulaşım', ad: 'Otobüs durağı sıklığı', b: 'durak/km²', f: v => nf(v, 1), yon: 1, r: 'mavi', src: K.iett, yil: '2026', ac: 'Kilometrekareye düşen İETT durağı.' },
  { k: 'yesil_kisi', g: 'Çevre', ad: 'Kişi başına aktif yeşil alan', b: 'm²', f: v => nf(v, 1), yon: 1, r: 'yesil', src: K.mi, yil: '2023', ac: 'Park, bahçe ve benzeri kullanılabilir yeşil alanın kişi başına düşen kısmı; orman dahil değildir.' },
  { k: 'yesil_alan', g: 'Çevre', ad: 'Orman ve park payı', b: '', f: v => yuzde(v), yon: 1, r: 'yesil', src: K.osm, yil: '2026', ac: 'Mahalle yüzölçümünün orman ve parkla kaplı kısmı.' },
  { k: 'canli_km2', g: 'Gündelik yaşam', ad: 'Kafe, lokanta ve kültür yoğunluğu', b: 'yer/km²', f: v => nf(v, 1), yon: 1, r: 'mavi', src: K.osm, yil: 'Ekim 2026', ac: 'OpenStreetMap’e işlenmiş kafe, lokanta, bar, müze, sinema ve tiyatrolar. Gönüllü katkısına dayandığından merkezi mahallelerde daha eksiksizdir.' },
  { k: 'gunluk_10bin', g: 'Gündelik yaşam', ad: 'Market ve eczane, 10.000 kişide', b: 'yer', f: v => nf(v, 1), yon: 1, r: 'mavi', src: K.osm, yil: 'Ekim 2026', ac: 'OpenStreetMap’e işlenmiş market ve eczane sayısı.' },
  { k: 'endeks', g: 'Gündelik yaşam', ad: 'Yaşam kalitesi endeksi', b: '/ 100', f: v => nf(v, 1), yon: 1, r: 'mavi', src: K.mi, yil: '2026 yayını', ac: 'İstanbul Üniversitesi’nin TÜBİTAK destekli projesinde 11 boyuttan üretilen endeks. En yüksek mahalle 100 olacak biçimde ölçeklenmiştir.' },
  { k: 'satis_m2', g: 'Konut', ad: 'Satılık konut, TL/m²', b: 'TL', f: v => nf(v), yon: 0, r: 'mercan', src: K.end, yil: 'Kasım 2026', ac: 'İlan bazlı ortalama m² fiyatı. İlçelerin tamamında, mahallelerin yaklaşık beşte birinde yayımlanmış TL değeri var.', seyrek: 1 },
  { k: 'kira_m2', g: 'Konut', ad: 'Kira, TL/m²', b: 'TL', f: v => nf(v), yon: 0, r: 'mercan', src: K.end, yil: 'Kasım 2026', ac: 'İlan bazlı aylık ortalama. İlçe değerleri, satış fiyatı ve brüt getiri oranından hesaplanmıştır; mahalle verisi sınırlıdır.', seyrek: 1, sadeceIlce: 1 },
  { k: 'konut_kira_5y', g: 'Konut', ad: 'Kira artışı, 2020–2025', b: '', f: v => isaret(v, 0), yon: 0, r: 'mercan', src: K.mi, yil: '2020–2025', ac: 'Kiralık konut fiyatlarının beş yıllık yüzde değişimi.' },
];
const gos = new Map(GOS.map(g => [g.k, g]));
const GRUPLAR = [...new Set(GOS.map(g => g.g))];
const deger = (g, v) => v == null ? 'Veri yok' : g.f(v) + (g.b ? ' ' + g.b : '');

const BOYUT = ['Afet direnci', 'Çevre ve yeşil alan', 'Demografi', 'Eğitime erişim', 'Ekonomik canlılık', 'Gelir ve refah', 'Gündelik hizmetler', 'Kentsel altyapı', 'Sağlık hizmetleri', 'Sosyal yaşam', 'Ulaşım'];
const TIP = [
  { ad: 'Genç ve kalabalık haneler', ac: 'Ortanca yaşın 30’un altında, hanelerin dört kişi civarında olduğu, hızla büyüyen dış mahalleler.' },
  { ad: 'Yoğun aile mahalleleri', ac: 'Km²’ye 30 bin kişi düşen, çocuklu ailelerin ağırlıkta olduğu, nüfusu duran mahalleler.' },
  { ad: 'Yerleşik orta kuşak', ac: 'Kentin en yaygın tipi: yoğun yapılaşma, orta yaş, üç kişilik haneler, hafif nüfus kaybı.' },
  { ad: 'Eğitimli orta yaş', ac: 'Üç kişiden bir kişinin üniversite mezunu olduğu, küçülen hanelerin mahalleleri.' },
  { ad: 'Yaşlanan eğitimli merkez', ac: 'Ortanca yaş 40’ın üstünde, hane 2,5 kişi, nüfusun yarısına yakını üniversiteli; nüfus en çok burada azalıyor.' },
  { ad: 'Seyrek çeper', ac: 'Geniş alana yayılmış, yeni konutla büyüyen kıyı ve kır mahalleleri.' },
];

/* Yüzdelik sıra: değerden küçük olanların payı */
const _sirali = {};
function sirali(k) { return _sirali[k] ??= KONUTLU.map(m => m[k]).filter(v => v != null).sort((a, b) => a - b); }
function yuzdelik(k, v) { if (v == null) return null; const a = sirali(k); let l = 0, h = a.length; while (l < h) { const m = (l + h) >> 1; a[m] < v ? l = m + 1 : h = m; } let u = l; while (u < a.length && a[u] === v) u++; return (l + u) / 2 / a.length * 100; }
const medyan = a => { const s = a.filter(v => v != null).sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
function agirlikli(a, k) { let t = 0, w = 0; for (const m of a) if (m[k] != null && m.nufus) { t += m[k] * m.nufus; w += m.nufus; } return w ? t / w : null; }
/* İstanbul geneli değer */
const _ist = {};
function istanbul(k) {
  if (k in _ist) return _ist[k];
  const t = n => topla(ILC, i => i[n]), N = t('nufus'), N19 = t('n2019');
  const ozel = { nufus: () => N, yogunluk: () => N / t('alan_km2'), buyume_19: () => (N / N19 - 1) * 100, buyume_yil: () => t('n2024') ? (N / t('n2024') - 1) * 100 : null,
    d_agir_1000: () => (t('d_cokagir') + t('d_agir')) / N19 * 1e3, d_can_1000: () => t('d_can') / N19 * 1e3, d_barinma_1000: () => t('d_barinma') / N19 * 1e3,
    durak_km2: () => t('durak') / t('alan_km2'), canli_km2: () => (t('yeme') + t('kafe') + t('bar') + t('kultur')) / t('alan_km2'), gunluk_10bin: () => (t('eczane') + t('market')) / N * 1e4,
    yesil_alan: () => topla(ILC, i => i.yesil_alan * i.alan_km2) / t('alan_km2'), satis_m2: () => VERI.istanbul.konut.satis_m2?.deger, kira_m2: () => VERI.istanbul.konut.kira_m2?.deger,
    hane: () => VERI.istanbul.demografi.household_size_2025, ortanca_yas: () => VERI.istanbul.demografi.median_age_2025, buyume_10: () => (N / t('n2015') - 1) * 100 };
  return _ist[k] = ozel[k] ? ozel[k]() : agirlikli(MAH, k);
}

/* Renk rampaları: açıkta küçük değer açık, koyuda küçük değer koyu */
const koyuMod = matchMedia('(prefers-color-scheme: dark)');
const RAMPA = {
  mavi: ['#dce6f8', '#b0c6ee', '#7d9fe0', '#4c78cd', '#2a55b0', '#163684', '#0c2156'],
  mercan: ['#fbe4dc', '#f6bfad', '#ee9378', '#de6646', '#bc4226', '#8c2a14', '#591709'],
  yesil: ['#e2efdc', '#bcdcb0', '#8cc27e', '#5aa352', '#328237', '#1a6026', '#0c3f18'],
  iki: ['#b23a1f', '#dd7356', '#f2b9a6', '#e6e5e1', '#abc2ec', '#5d86d6', '#2049a0'],
};
const RAMPAK = {
  mavi: ['#1d2a47', '#23407c', '#2b58ab', '#4177d2', '#6c9be6', '#a0c0f3', '#d6e4fc'],
  mercan: ['#3b211b', '#672a1b', '#96391f', '#c5512f', '#e57b58', '#f3aa91', '#fbdcd1'],
  yesil: ['#1b2f1d', '#21502a', '#2b7237', '#429349', '#6db36c', '#a2d09b', '#d9efd3'],
  iki: ['#ef7a5b', '#c2553a', '#7c4236', '#3c3d42', '#37507f', '#4373c6', '#83aaf0'],
};
const rampa = r => (koyuMod.matches ? RAMPAK : RAMPA)[r];
/* Sınıf eşikleri: ıraksakta sabit, diğerlerinde yedide birlik dilimler */
function esikler(g, kayit) {
  if (g.kes) return g.kes;
  const a = kayit.map(m => m[g.k]).filter(v => v != null).sort((x, y) => x - y); if (!a.length) return [];
  const yuv = v => { const u = 10 ** Math.max(-2, Math.floor(Math.log10(Math.abs(v) || 1)) - 1); return +(Math.round(v / u) * u).toFixed(2); };
  return [...new Set([1, 2, 3, 4, 5, 6].map(i => yuv(a[Math.floor(a.length * i / 7)])))].filter(e => e > a[0]);
}
function renkler(g, n) { let r = [...rampa(g.r)]; if (g.ters) r.reverse(); if (n === 7) return r; return Array.from({ length: n }, (_, i) => r[Math.round(i * 6 / Math.max(1, n - 1))]); }
