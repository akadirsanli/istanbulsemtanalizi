/* Yönlendirme, arama, ortak olaylar */
'use strict';
function git() {
  const [, sayfa = 'harita', ...p] = (location.hash || '#/harita').split('/').map(decodeURIComponent), hrt = sayfa === 'harita';
  ipucuGizle(); $('#s-harita').hidden = !hrt; $('#sayfa').hidden = hrt; $('#sayfa').onclick = null;
  $$('#menu a').forEach(a => a.getAttribute('href') === '#/' + sayfa ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (hrt) {
    document.title = 'İstanbul semt analizi'; H.secili = null; H.ilce = null;
    if (!$('#gosterge-panel').innerHTML) gostergePaneli();
    haritaRenk(); haritaKur();
    if (p[0] === 'ilce') { const i = ilcAd.get(ilceSlug.get(p[1])); if (i) { H.ilce = i.ilce; ilceKart(i); odakla([GEOI.features.find(f => f.properties.ilce === i.ilce)], 13); } else genelKart(); }
    else if (p[0] && mahId.has(+p[0])) { const m = mahId.get(+p[0]); H.secili = m.id; if (H.duzey === 'ilce') { H.duzey = 'mahalle'; gostergePaneli(); haritaRenk(); } mahalleKart(m); odakla([GEOM.features.find(f => f.properties.id === m.id)], 13.5); }
    else genelKart();
    $('#detay').scrollTop = 0; secimCiz(); return;
  }
  ({ demografi: demografiSayfa, bul: bulSayfa, tablo: tabloSayfa, yontem: yontemSayfa, karsilastir: () => karsSayfa(p[0]), mahalle: () => mahalleSayfa(p[0]), ilce: () => ilceSayfa(p[0]) }[sayfa] || bulunamadi)();
  scrollTo(0, 0);
}
/* Arama */
const ARA = [...ILC.map(i => ({ s: sade(i.ilce), t: i.ilce, a: 'ilçe', u: '#/harita/ilce/' + ilSlug(i.ilce), n: 1e7 + i.nufus })), ...MAH.map(m => ({ s: sade(m.ad), t: m.ad, a: m.ilce, u: '#/harita/' + m.id, n: m.nufus || 0, h: sade(m.ad + ' ' + m.ilce) + '|' + sade(m.ilce + ' ' + m.ad) }))];
{
  const g = $('#ara'), l = $('#ara-liste'); let sec = -1, son = [];
  const kapat = () => { l.hidden = true; g.setAttribute('aria-expanded', 'false'); g.removeAttribute('aria-activedescendant'); sec = -1; };
  const isaretle = () => { $$('li', l).forEach((x, i) => { x.setAttribute('aria-selected', i === sec); if (i === sec) { x.scrollIntoView({ block: 'nearest' }); g.setAttribute('aria-activedescendant', x.id); } }); };
  const ac2 = u => { location.hash = u; g.value = ''; kapat(); g.blur(); };
  g.oninput = () => { const q = sade(g.value.trim()); if (!q) return kapat(); son = ARA.map(x => [x, x.s === q ? 0 : x.s.startsWith(q) ? 1 : x.s.includes(' ' + q) ? 2 : (x.h || x.s).includes(q) ? 3 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1] || b[0].n - a[0].n).slice(0, 12).map(x => x[0]); sec = -1;
    l.innerHTML = son.length ? son.map((x, i) => `<li role="option" id="ao-${i}" data-i="${i}" aria-selected="false">${esc(x.t)}<span>${esc(x.a)}</span></li>`).join('') : '<li role="option" aria-disabled="true">Sonuç yok</li>'; l.hidden = false; g.setAttribute('aria-expanded', 'true'); };
  g.onkeydown = e => { if (e.key === 'Escape') kapat(); if (l.hidden || !son.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sec = (sec + (e.key === 'ArrowDown' ? 1 : -1) + son.length) % son.length; isaretle(); } if (e.key === 'Enter') { e.preventDefault(); ac2(son[Math.max(0, sec)].u); } };
  l.onpointerdown = e => { const t = e.target.closest('[data-i]'); if (t) { e.preventDefault(); ac2(son[+t.dataset.i].u); } };
  g.onblur = () => setTimeout(kapat, 120);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-kars]'); if (b) { karsEkle(b.dataset.kars); b.outerHTML = `<a class="dugme" href="#/karsilastir">Karşılaştırmayı aç (${KARS.a.length})</a>`; } });
addEventListener('hashchange', git); git();
