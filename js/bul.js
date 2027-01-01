/* Mahalle bulucu: ağırlıklar yüzdelik sıralarla çarpılır, sonuç açık açık gösterilir */
'use strict';
const OLC = [
  { k: 'ulasim', ad: 'Raylı sistem ve metrobüs', ac: 'En yakın istasyona uzaklık', f: m => 100 - yuzdelikF('_hizli', Math.min(m.rayli_km, m.metrobus_km)) },
  { k: 'butce', ad: 'Uygun fiyat', ac: 'Satılık m² fiyatı; mahalle verisi yoksa ilçe', f: m => { const v = fiyat(m).v; return v == null ? null : 100 - yuzdelikF('_fiyat', v); } },
  { k: 'deprem', ad: 'Düşük deprem riski', ac: 'Ağır hasar ve can kaybı tahmini, nüfusa oranla', f: m => m.d_agir_1000 == null ? null : 100 - (yuzdelik('d_agir_1000', m.d_agir_1000) + yuzdelik('d_can_1000', m.d_can_1000)) / 2 },
  { k: 'yesil', ad: 'Yeşil alan', ac: 'Kişi başına yeşil alan, orman ve park payı', f: m => ort([yuzdelik('yesil_kisi', m.yesil_kisi), yuzdelik('yesil_alan', m.yesil_alan)]) },
  { k: 'sakin', ad: 'Sakinlik', ac: 'Düşük nüfus yoğunluğu', f: m => 100 - yuzdelik('yogunluk', m.yogunluk) },
  { k: 'canli', ad: 'Sokak hayatı', ac: 'Kafe, lokanta ve kültür yoğunluğu', f: m => yuzdelik('canli_km2', m.canli_km2) },
  { k: 'hizmet', ad: 'Market, eczane, okul', ac: '10.000 kişiye düşen hizmet ve devlet okuluna erişim', f: m => ort([yuzdelik('gunluk_10bin', m.gunluk_10bin), m.okul_devlet]) },
  { k: 'egitim', ad: 'Eğitimli nüfus', ac: 'Üniversite mezunu oranı', f: m => yuzdelik('universite', m.universite) },
];
const ort = a => { const b = a.filter(v => v != null); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
const _dz = {}; function yuzdelikF(k, v) { _dz[k] ??= KONUTLU.map(m => k === '_fiyat' ? fiyat(m).v : Math.min(m.rayli_km, m.metrobus_km)).filter(x => x != null).sort((a, b) => a - b); const a = _dz[k]; let n = 0, e = 0; for (const x of a) { if (x < v) n++; else if (x === v) e++; else break; } return (n + e / 2) / a.length * 100; }
const HAZIR = { 'Dengeli': [3, 3, 3, 2, 2, 2, 2, 0], 'Çocuklu aile': [2, 3, 4, 4, 3, 0, 4, 1], 'Genç çalışan': [5, 3, 2, 1, 0, 5, 2, 1], 'Emekli': [2, 2, 4, 5, 5, 1, 4, 0], 'Dar bütçe': [4, 5, 3, 1, 0, 0, 3, 0] };
const B = { w: [...HAZIR['Dengeli']], yaka: '', yas: '', enfazla: '', n: 15 };
try { const s = JSON.parse(localStorage.getItem('isa-bul')); if (s && Array.isArray(s.w) && s.w.length === OLC.length) Object.assign(B, s, { n: 15 }); } catch { }
let _puan; const puanlar = () => _puan ??= new Map(KONUTLU.filter(m => m.nufus >= 1000).map(m => [m, OLC.map(o => o.f(m))]));
function bulSayfa() {
  document.title = 'Mahalle bul · İstanbul semt analizi';
  $('#sayfa').innerHTML = `<section class="bant"><h1>Size uyan mahalleyi bulun</h1><p class="alinti" style="margin-top:12px">Neyin ne kadar önemli olduğunu belirleyin; ${nf(puanlar().size)} mahalle buna göre sıralansın.</p><div class="bulucu" style="margin-top:28px"><form id="bul-form" aria-label="Öncelikler"><div class="dugmeler" style="margin-top:0">${Object.keys(HAZIR).map(h => `<button class="dugme" type="button" data-hazir="${h}">${h}</button>`).join('')}</div>${OLC.map((o, i) => `<label class="ayar"><span><strong>${o.ad}</strong><output id="o-${i}"></output></span><small>${o.ac}</small><input type="range" min="0" max="5" step="1" data-i="${i}" id="w-${i}"></label>`).join('')}
    <div class="suzgec"><label>Yaka<select id="b-yaka"><option value="">Hepsi</option><option>Avrupa</option><option>Anadolu</option></select></label><label>Mahalle yaşı<select id="b-yas"><option value="">Fark etmez</option><option value="genc">Genç (33 altı)</option><option value="orta">Orta (33–38)</option><option value="olgun">Olgun (38 üstü)</option></select></label><label>En fazla TL/m² (satılık)<input id="b-fiyat" type="number" inputmode="numeric" min="0" step="5000" placeholder="Sınır yok" style="width:190px"></label></div></form><div id="bul-sonuc" aria-live="polite"></div></div></section>`;
  const on = ['önemsiz', 'çok az', 'az', 'orta', 'önemli', 'çok önemli'];
  const form = () => { OLC.forEach((_, i) => { $('#w-' + i).value = B.w[i]; $('#w-' + i).setAttribute('aria-valuetext', on[B.w[i]]); $('#o-' + i).textContent = on[B.w[i]]; }); $('#b-yaka').value = B.yaka; $('#b-yas').value = B.yas; $('#b-fiyat').value = B.enfazla; };
  const hesap = () => {
    form(); try { localStorage.setItem('isa-bul', JSON.stringify({ w: B.w, yaka: B.yaka, yas: B.yas, enfazla: B.enfazla })); } catch { }
    const T = B.w.reduce((a, b) => a + b, 0), r = [];
    if (!T) { $('#bul-sonuc').innerHTML = '<p>Sıralama için en az bir ölçütü önemli yapın.</p>'; return; }
    for (const [m, p] of puanlar()) {
      if (B.yaka && m.yaka !== B.yaka) continue;
      if (B.yas && (m.ortanca_yas == null || (B.yas === 'genc' ? m.ortanca_yas >= 33 : B.yas === 'orta' ? m.ortanca_yas < 33 || m.ortanca_yas > 38 : m.ortanca_yas <= 38))) continue;
      if (B.enfazla && !(fiyat(m).v <= +B.enfazla)) continue;
      let s = 0, w = 0; p.forEach((v, i) => { if (v != null) { s += v * B.w[i]; w += B.w[i]; } }); if (w < T * .7) continue; r.push([m, s / w, p]);
    }
    r.sort((a, b) => b[1] - a[1]);
    $('#bul-sonuc').innerHTML = r.length ? `<h2>${nf(r.length)} mahalle uyuyor</h2>${r.slice(0, B.n).map(([m, s, p], i) => { const e = p.map((v, j) => [v, j]).filter(x => x[0] != null && B.w[x[1]]).sort((a, b) => b[0] - a[0]), fy = fiyat(m); return `<article class="sonuc"><b>${i + 1}</b><div><h3><a href="#/mahalle/${m.id}">${esc(m.ad)}</a> <small class="not">${esc(m.ilce)}</small></h3><p>Güçlü: ${e.slice(0, 2).map(x => OLC[x[1]].ad.toLocaleLowerCase('tr')).join(', ')}. ${e.at(-1)[0] < 50 ? 'Zayıf: ' + OLC[e.at(-1)[1]].ad.toLocaleLowerCase('tr') + '.' : ''}</p><div class="parca"><span>${nf(m.nufus)} kişi</span>${m.ortanca_yas ? `<span>ortanca yaş ${nf(m.ortanca_yas, 0)}</span>` : ''}<span>istasyon ${istUzak(Math.min(m.rayli_km, m.metrobus_km))}</span><span>${nf(fy.v)} TL/m² (${fy.n})</span></div></div><div class="puan" aria-label="Uyum puanı">${nf(s)}</div></article>`; }).join('')}${r.length > B.n ? '<div class="dugmeler"><button class="dugme" type="button" id="b-daha">Daha fazla göster</button></div>' : ''}<p class="kaynak">Puan, her ölçütte mahallenin İstanbul içindeki yüzdelik sırasının ağırlıklı ortalamasıdır; 100 en iyi. Ağırlıkların %30’undan fazlasında verisi eksik mahalleler listelenmez.</p>` : '<h2>Uyan mahalle yok</h2><p>Fiyat sınırını yükseltin veya yaş ve yaka seçimini kaldırın.</p>';
    const d = $('#b-daha'); if (d) d.onclick = () => { B.n += 15; hesap(); };
  };
  const F = $('#bul-form'); F.onsubmit = e => e.preventDefault();
  F.oninput = e => { const t = e.target; if (t.dataset.i) B.w[+t.dataset.i] = +t.value; if (t.id === 'b-yaka') B.yaka = t.value; if (t.id === 'b-yas') B.yas = t.value; if (t.id === 'b-fiyat') B.enfazla = t.value; B.n = 15; hesap(); };
  F.onclick = e => { const h = e.target.dataset?.hazir; if (h) { B.w = [...HAZIR[h]]; B.n = 15; hesap(); } };
  hesap();
}
