/* Mahalle ve ilçe kartları, tam sayfa profiller */
'use strict';
const SERI = Array.from({ length: 11 }, (_, i) => 2015 + i);
const seri = x => SERI.map(y => ({ y, v: x['n' + y] }));
const yerSoz = (k, v, yuk, dus) => { const p = yuzdelik(k, v); return p == null ? null : p >= 50 ? `İstanbul mahallelerinin ${yuzde(Math.min(99, Math.round(p)))} kadarından ${yuk}` : `İstanbul mahallelerinin ${yuzde(Math.min(99, 100 - Math.round(p)))} kadarından ${dus}`; };
const istUzak = km => km < 1 ? nf(Math.round(km * 20) * 50) + ' m' : nf(km, 1) + ' km';

/* Veriden üretilen özet: yalnızca ölçülen değerleri söze döker */
function ozet(m) {
  const c = [];
  if (!m.nufus) return 'Bu alan organize sanayi, askeri bölge veya yeni kurulan bir birim; konut nüfusu yayımlanmıyor.';
  c.push(`${m.nufus_yili} sonunda ${nf(m.nufus)} kişi yaşıyordu` + (m.buyume_19 != null ? (Math.abs(m.buyume_19) < 1.5 ? '; nüfus 2019’dan beri neredeyse aynı.' : `; nüfus 2019’dan beri ${yuzde(Math.abs(m.buyume_19), 1)} ${m.buyume_19 > 0 ? 'arttı' : 'azaldı'}.`) : '.'));
  if (m.cocuk != null && m.nufus >= 500) c.push(`18 yaşından küçüklerin payı ${yuzde(m.cocuk, 1)}${m.cocuk_2015 ? `; 2015’te ${yuzde(m.cocuk_2015, 1)} idi` : ''}.`);
  if (m.ortanca_yas) c.push(`Ortanca yaş ${nf(m.ortanca_yas, 1)}: ${yerSoz('ortanca_yas', m.ortanca_yas, 'daha yaşlı', 'daha genç')}.`);
  if (m.universite) c.push(`Üniversite mezunu oranı ${yuzde(m.universite)}${m.hane && m.hane < 6 ? `, hane büyüklüğü ${nf(m.hane, 2)} kişi` : ''}.`);
  if (m.d_agir_1000 != null) c.push(`7,5’lik deprem senaryosunda ${nf(m.d_cokagir + m.d_agir)} binada ağır hasar bekleniyor${m.d_agir_1000 > 0 ? ` (${yerSoz('d_agir_1000', m.d_agir_1000, 'yüksek', 'düşük')}, nüfusa oranla)` : ''}.`);
  c.push(`En yakın raylı istasyon ${m.rayli_ad} (${m.rayli_hat}), ${istUzak(m.rayli_km)} uzakta.`);
  return c.join(' ');
}
/* En çok benzeyen mahalleler: yaş, hane, eğitim, yoğunluk, büyüme z-uzaklığı */
const BENZ = ['ortanca_yas', 'hane', 'egitim', 'universite', 'yogunluk', 'buyume_19'];
let _z; function benzer(m, n = 6) {
  _z ??= BENZ.map(k => { const a = KONUTLU.map(x => x[k]).filter(v => v != null).map(v => k === 'yogunluk' ? Math.log(v) : v), o = a.reduce((s, v) => s + v, 0) / a.length; return [o, Math.sqrt(a.reduce((s, v) => s + (v - o) ** 2, 0) / a.length)]; });
  const z = x => BENZ.map((k, i) => x[k] == null ? null : Math.max(-3, Math.min(3, ((k === 'yogunluk' ? Math.log(x[k]) : x[k]) - _z[i][0]) / _z[i][1]))), a = z(m); if (a.slice(0, 4).includes(null)) return [];
  return KONUTLU.filter(x => x !== m && x.ortanca_yas != null && x.ilce !== m.ilce).map(x => { const b = z(x); return [x, Math.sqrt(a.reduce((s, v, i) => s + (v == null || b[i] == null ? .5 : (v - b[i]) ** 2), 0))]; }).sort((x, y) => x[1] - y[1]).slice(0, n).map(x => x[0]);
}
const fiyat = m => { const i = ilcAd.get(m.ilce); return m.satis_m2 ? { v: m.satis_m2, n: 'mahalle', ay: m.fiyat_ay } : { v: i.satis_m2, n: 'ilçe ortalaması', ay: '2026-11' }; };
const ayAd = a => { const [y, m] = (a || '').split('-'); return ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][+m] + ' ' + y; };

function mahalleKart(m) {
  const g = gos.get(H.g), ek = ['nufus', 'buyume_19', 'cocuk', 'ortanca_yas', 'universite', 'd_agir_1000', 'rayli_km', 'yesil_kisi'].filter(k => k !== H.g);
  $('#detay').innerHTML = `<div class="kim"><h2>${esc(m.ad)}</h2><p><a href="#/harita/ilce/${ilSlug(m.ilce)}">${esc(m.ilce)}</a> · ${m.yaka} Yakası</p>${m.tip != null ? `<p><span class="rozet">${esc(TIP[m.tip].ad)}</span></p>` : ''}</div>
   <p class="ozet">${esc(ozet(m))}</p><div class="dugmeler"><a class="dugme ana" href="#/mahalle/${m.id}">Tüm profil</a><button class="dugme" type="button" data-kars="m${m.id}">Karşılaştırmaya ekle</button></div>
   ${m.nufus ? [H.g, ...ek].map(k => olcut(k, m[k], { ilce: m.ilce })).join('') : ''}<p class="not" style="margin-top:12px">Yuvarlak işaret mahalleyi, dikey çizgi İstanbul genelini gösterir.</p>`;
}
function ilceKart(i) {
  const g = gos.get(H.g), a = MAH.filter(m => m.ilce === i.ilce && m[g.k] != null && m.nufus >= 200).sort((x, y) => y[g.k] - x[g.k]);
  $('#detay').innerHTML = `<div class="kim"><h2>${esc(i.ilce)}</h2><p>${i.yaka} Yakası · ${i.mahalle} mahalle · ${nf(i.nufus)} kişi</p></div><div class="buyuk"><b>${esc(g.f(i[g.k]))}</b><span>${esc(g.b)}</span></div><p class="not">${esc(g.ad)} · İstanbul ${esc(g.f(istanbul(g.k)))}</p>
   <div class="dugmeler"><a class="dugme ana" href="#/ilce/${ilSlug(i.ilce)}">İlçe profili</a><button class="dugme" type="button" data-kars="i${ilSlug(i.ilce)}">Karşılaştırmaya ekle</button></div>
   <h3>Mahalleler</h3><ol class="liste">${a.map(m => `<li><a href="#/harita/${m.id}"><span>${esc(m.ad)}</span><b>${esc(g.f(m[g.k]))}</b></a></li>`).join('')}</ol>`;
}
const rakam = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
function boyutlar(m) { return `<div class="boyutlar">${BOYUT.map((b, i) => `<div><span>${b}</span><s aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(k => `<i class="${k <= 8 - m['b' + i] ? 'd' : ''}"></i>`).join('')}</s><em>${8 - m['b' + i]} / 7</em></div>`).join('')}</div>`; }

function mahalleSayfa(id) {
  const m = mahId.get(+id); if (!m) return bulunamadi();
  const i = ilcAd.get(m.ilce), fy = fiyat(m), b = benzer(m), kom = MAH.filter(x => x.ilce === m.ilce && x !== m && x.nufus).map(x => [x, Math.hypot((x.x - m.x) * 84, (x.y - m.y) * 111)]).sort((x, y) => x[1] - y[1]).slice(0, 6).map(x => x[0]);
  const S = $('#sayfa'); document.title = `${m.ad}, ${m.ilce} · İstanbul semt analizi`;
  const lis = a => `<ul class="liste">${a.map(x => `<li><a href="#/mahalle/${x.id}"><span>${esc(x.ad)} <small>${esc(x.ilce)}</small></span><b>${nf(x.nufus)}</b></a></li>`).join('')}</ul>`;
  const B = ks => ks.map(k => olcut(k, m[k], { ilce: m.ilce })).join('') || '<p class="not">Bu başlıkta yayımlanmış veri yok.</p>';
  S.innerHTML = `<section class="bant koyu"><p class="iz"><a href="#/harita/${m.id}">Harita</a> / <a href="#/ilce/${ilSlug(m.ilce)}">${esc(m.ilce)}</a></p><h1>${esc(m.ad)}</h1><p class="alinti" style="margin-top:14px;font-size:18px">${esc(ozet(m))}</p>
    <div class="rakamlar">${rakam(nf(m.nufus), `kişi${m.nufus_yili ? `, ${m.nufus_yili} sonu` : ''}`)}${rakam(nf(m.yogunluk), 'kişi/km²')}${rakam(nf(m.ortanca_yas, 1), 'ortanca yaş, 2024')}${rakam(m.hane > 6 ? '–' : nf(m.hane, 2), 'kişi/hane, 2024')}${rakam(yuzde(m.universite), 'üniversite mezunu, 2024')}${rakam(nf(fy.v), `TL/m² satılık, ${fy.n}`)}</div>
    <div class="dugmeler" style="margin-top:26px"><button class="dugme" type="button" data-kars="m${m.id}">Karşılaştırmaya ekle</button><a class="dugme" href="#/harita/${m.id}">Haritada göster</a></div></section>
   <section class="bant"><div class="iki genis"><div><h2>Nüfus nereye gidiyor?</h2><div id="p-seri" class="sekil"></div><p class="kaynak">TÜİK ADNKS, yıl sonu nüfusları.</p></div><div>${m.tip != null ? `<h3>${esc(TIP[m.tip].ad)}</h3><p>${esc(TIP[m.tip].ac)}</p><p style="margin-top:8px"><a href="#/demografi">Altı mahalle tipi</a></p>` : ''}${m.endeks != null ? `<h3 style="margin-top:22px">On bir boyutta yaşam kalitesi</h3><p class="not">7 en iyi küme. Endeks ${nf(m.endeks, 1)} / 100, ${nf(MAH.filter(x => x.endeks != null).length)} mahalle arasında ${nf(1 + KONUTLU.filter(x => x.endeks > m.endeks).length)}. sırada.</p>${boyutlar(m)}<p class="kaynak">Mahallem İstanbul, İÜ, 2026. “Demografi” boyutu da projenin kendi kümelemesidir; iyi-kötü yargısı projeye aittir.</p>` : ''}</div></div></section>
   <section class="bant alt"><div class="iki"><div><h2>Kimler yaşıyor?</h2>${B(['cocuk', 'ortanca_yas', 'hane', 'universite', 'egitim', 'egitim_fark', 'yogunluk'])}</div><div><h2>Deprem</h2>${m.d_orta != null ? `<p class="ozet">Senaryoda ${nf(m.d_cokagir)} çok ağır, ${nf(m.d_agir)} ağır ve ${nf(m.d_orta)} orta hasarlı bina; ${nf(m.d_can)} can kaybı ve ${nf(m.d_barinma)} hanede geçici barınma ihtiyacı tahmin ediliyor.</p>` : ''}${B(['d_agir_1000', 'd_can_1000', 'd_barinma_1000'])}<p class="not" style="margin-top:12px">Mahalle ortalaması tek bir binanın güvenliğini göstermez. 2020’den sonra yenilenen binalar hesaba katılmamıştır.</p></div></div></section>
   <section class="bant"><div class="iki"><div><h2>Ulaşım</h2><p class="ozet">En yakın raylı istasyon: ${esc(m.rayli_ad)} (${esc(m.rayli_hat)}), ${istUzak(m.rayli_km)}. Mahallede ${nf(m.durak)} otobüs durağı var, ${nf(m.hat)} hat uğruyor.</p>${B(['rayli_km', 'metrobus_km', 'durak_km2'])}</div><div><h2>Gündelik yaşam ve çevre</h2><p class="ozet">Haritalanmış ${[[m.okul, 'okul'], [m.eczane, 'eczane'], [m.market, 'market'], [m.kafe, 'kafe'], [m.yeme, 'lokanta'], [m.park, 'park'], [m.hastane, 'hastane']].filter(x => x[0]).map(x => nf(x[0]) + ' ' + x[1]).join(', ') || 'yer bulunmuyor'}.</p>${B(['yesil_kisi', 'yesil_alan', 'canli_km2', 'gunluk_10bin'])}</div></div></section>
   <section class="bant alt"><div class="uc"><div><h2>Konut</h2><div class="olcut"><div><span>Satılık, m²</span><b>${tl(fy.v)}</b></div><small>${fy.n}, ${ayAd(fy.ay)}, Endeksa ilan verisi</small></div><div class="olcut"><div><span>Kira, m² başına</span><b>${tl(m.kira_m2 || i.kira_m2)}</b></div><small>${m.kira_m2 ? 'mahalle' : 'ilçe ortalaması, hesaplanmış'}</small></div>${m.konut_kira_5y ? `<div class="olcut"><div><span>Kira artışı, 2020–2025</span><b>${isaret(m.konut_kira_5y, 0)}</b></div><small>Mahallem İstanbul · İstanbul ortalaması ${isaret(istanbul('konut_kira_5y'), 0)}</small></div>` : ''}</div>
     <div><h2>Benzer mahalleler</h2><p class="not">Başka ilçelerde yaş, hane, eğitim, yoğunluk ve büyüme bakımından en yakın olanlar.</p>${b.length ? lis(b) : '<p class="not">Demografi verisi olmadığı için hesaplanamadı.</p>'}</div><div><h2>Komşular</h2><p class="not">${esc(m.ilce)} içinde merkezi en yakın olanlar.</p>${lis(kom)}</div></div></section>`;
  cizgi($('#p-seri'), seri(m), { b: 'kişi', h: 230 });
}
function ilceSayfa(slug) {
  const i = ilcAd.get(ilceSlug.get(slug)); if (!i) return bulunamadi();
  const ms = MAH.filter(m => m.ilce === i.ilce), d = VERI.baglam[i.ilce] || {}, s = d.secim2024; document.title = `${i.ilce} · İstanbul semt analizi`;
  const sira = (k, t = 1) => 1 + ILC.filter(x => x[k] != null && (t > 0 ? x[k] > i[k] : x[k] < i[k])).length;
  const sat = (k, ek = '') => { const g = gos.get(k); return i[k] == null ? '' : `<div class="olcut"><div><span>${esc(g.ad)}</span><b>${esc(deger(g, i[k]))}</b></div><small>39 ilçede ${sira(k)}. en yüksek · İstanbul ${esc(g.f(istanbul(k)))}${ek}</small></div>`; };
  const uc = (k, n) => { const a = ms.filter(m => m[k] != null && m.nufus >= 1000).sort((x, y) => y[k] - x[k]); return n > 0 ? a[0] : a.at(-1); };
  const yas = [['0–14', i.yas0_14], ['15–64', i.yas15_64], ['65+', i.yas65]], ug = uc('universite', 1), ud = uc('universite', -1), bg = uc('buyume_19', 1), bd = uc('buyume_19', -1);
  $('#sayfa').innerHTML = `<section class="bant koyu"><p class="iz"><a href="#/harita/ilce/${slug}">Harita</a> / ${i.yaka} Yakası</p><h1>${esc(i.ilce)}</h1><p class="alinti" style="margin-top:14px;font-size:18px">${nf(i.mahalle)} mahallede ${nf(i.nufus)} kişi. Nüfus 2019’dan beri ${yuzde(Math.abs(i.buyume_19), 1)} ${i.buyume_19 >= 0 ? 'arttı' : 'azaldı'}.${ug && ug !== ud ? ` Üniversite mezunu oranı ${esc(ug.ad)} mahallesinde ${yuzde(ug.universite)}, ${esc(ud.ad)} mahallesinde ${yuzde(ud.universite)}.` : ''}${bg && bd && bg !== bd ? ` 2019’dan beri en hızlı değişim uçları: ${esc(bg.ad)} ${isaret(bg.buyume_19)}, ${esc(bd.ad)} ${isaret(bd.buyume_19)}.` : ''}</p>
    <div class="rakamlar">${rakam(nf(i.nufus), 'kişi, 31.12.2025')}${rakam(nf(i.yogunluk), 'kişi/km²')}${rakam(yuzde(i.yas65, 1), '65 yaş ve üstü')}${rakam(yuzde(i.yas0_14, 1), '0–14 yaş')}${rakam(nf(i.dogum_bin, 1), 'doğum, 1.000 kişide, 2025')}${rakam(nf(i.satis_m2), 'TL/m² satılık, Kasım 2026')}</div>
    <div class="dugmeler" style="margin-top:26px"><button class="dugme" type="button" data-kars="i${slug}">Karşılaştırmaya ekle</button><a class="dugme" href="#/harita/ilce/${slug}">Haritada göster</a></div></section>
   <section class="bant"><div class="iki"><div><h2>Nüfus</h2><div id="p-seri" class="sekil"></div><p class="kaynak">TÜİK ADNKS yıl sonu nüfusları.</p><h3 style="margin-top:26px">Nasıl yaşıyorlar?</h3><p class="not" style="margin-bottom:10px">${nf(i.hane_sayisi)} hane, ortalama ${nf(i.hane25, 2)} kişi (2019’da ${nf(i.hane19, 2)}).</p>${haneTip(i)}<p class="kaynak">TÜİK, 2025, hane tipleri.</p></div><div><h2>Yaş piramidi</h2><div id="p-pir" class="sekil"></div><p class="kaynak">TÜİK, 31.12.2025, nüfus içindeki pay. Ortanca yaş ${nf(i.ortanca25, 1)} (yaş gruplarından hesaplandı); ${yas.map(([a, v]) => `${a} yaş ${yuzde(v, 1)}`).join(', ')}.</p>
     <p style="margin-top:14px">${nf(i.kadin)} kadın, ${nf(i.erkek)} erkek: 100 kadına ${nf(i.erkek / i.kadin * 100, 1)} erkek. İstanbul dışı illere kayıtlılar arasında en kalabalık grup ${esc(i.koken)}${i.koken_sayi ? ` (${nf(i.koken_sayi)} kişi)` : ''}. 2022 sosyoekonomik gelişmişlik sıralamasında 973 ilçe içinde ${i.sege_tr}., İstanbul’da ${i.sege_ist}. sırada.</p></div></div></section>
   <section class="bant alt"><div class="uc"><div><h2>Demografi</h2>${['ortanca_yas', 'hane', 'universite', 'egitim_fark'].map(k => sat(k)).join('')}</div><div><h2>Deprem</h2>${sat('d_agir_1000')}${sat('d_can_1000')}<p class="ozet">Senaryo toplamı: ${nf(i.d_cokagir + i.d_agir)} ağır hasarlı bina, ${nf(i.d_can)} can kaybı, ${nf(i.d_barinma)} hanede barınma ihtiyacı.</p></div><div><h2>Ulaşım, çevre, konut</h2>${['rayli_km', 'yesil_kisi', 'yesil_alan'].map(k => sat(k)).join('')}<div class="olcut"><div><span>Kira, m² başına</span><b>${tl(i.kira_m2)}</b></div><small>Endeksa verisinden hesaplanmış, Kasım 2026${i.amortisman ? ` · amortisman ${i.amortisman} yıl` : ''}</small></div></div></div></section>
   <section class="bant"><div class="iki"><div><h2>Son gelişmeler</h2>${d.degisim?.length ? `<ul class="olay">${d.degisim.map(o => `<li>${esc(o.metin)}<br><small>${o.tarih ? esc(o.tarih.split('-').length === 3 ? o.tarih.split('-').reverse().join('.') : ayAd(o.tarih)) + ' · ' : ''}${kaynakBag(o.src)}</small></li>`).join('')}</ul>` : '<p class="not">2024 sonrasına ait doğrulanabilir bir gelişme derlenemedi.</p>'}</div><div><h2>31 Mart 2024 seçimi</h2>${s ? `<p>Belediye başkanlığını ${esc(s.parti)} adayı ${esc(s.baskan)} ${yuzde(s.oy_pct, 2)} oyla kazandı.</p><p class="kaynak">${kaynakBag(s.src)}. Seçimden sonraki görev değişiklikleri bu sayfada izlenmiyor.</p>` : ''}</div></div></section>
   <section class="bant alt"><h2>${esc(i.ilce)} mahalleleri</h2><div id="ilce-tablo"></div></section>`;
  cizgi($('#p-seri'), seri(i), { b: 'kişi', h: 230 });
  piramit($('#p-pir'), VERI.piramit.ilce[i.ilce]);
  tablo($('#ilce-tablo'), ms.filter(m => m.nufus), ['nufus', 'buyume_19', 'cocuk', 'ortanca_yas', 'hane', 'universite', 'd_agir_1000', 'rayli_km', 'yesil_kisi'], { k: 'nufus', y: -1, ilce: false });
}
const KAYNAK = new Map((VERI.kaynaklar || []).map(s => [s.id, s]));
function kaynakBag(src) { const s = KAYNAK.get(Array.isArray(src) ? src[0] : src); if (!s) return ''; let h = ''; try { const u = new URL(s.url); h = /^https?:$/.test(u.protocol) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(u.hostname.replace('www.', ''))}</a>` : ''; } catch { } return h; }
function bulunamadi() { $('#sayfa').innerHTML = '<section class="bant"><h1>Böyle bir sayfa yok</h1><p style="margin-top:12px"><a href="#/harita">Haritaya dönün</a> ya da yukarıdan mahalle arayın.</p></section>'; }
