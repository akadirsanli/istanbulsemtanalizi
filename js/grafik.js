/* Küçük SVG grafik araçları. Hepsi genişliğe göre çizilir, ipucu #ipucu öğesinde gösterilir. */
'use strict';
const ipucu = $('#ipucu');
function ipucuGoster(e, html) { ipucu.innerHTML = html; ipucu.hidden = false; const w = ipucu.offsetWidth, h = ipucu.offsetHeight; let x = e.clientX + 14, y = e.clientY + 14; if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y + h > innerHeight - 8) y = e.clientY - h - 14; ipucu.style.left = Math.max(8, x) + 'px'; ipucu.style.top = Math.max(8, y) + 'px'; }
const ipucuGizle = () => { ipucu.hidden = true; };
addEventListener('scroll', ipucuGizle, { passive: true });
document.addEventListener('pointermove', e => { const t = e.target.closest?.('[data-ip]'); if (t) ipucuGoster(e, t.dataset.ip); else if (!e.target.closest?.('[data-nokta]')) ipucuGizle(); });

/* Bir kapsayıcıya boyuta duyarlı çizim bağlar */
const cizimler = new Set();
const izle = new ResizeObserver(es => es.forEach(e => { const f = e.target._ciz; const w = Math.round(e.contentRect.width); if (f && w && w !== e.target._w) { e.target._w = w; f(w); } }));
function ciz(el, f) { el._ciz = f; el._w = 0; izle.observe(el); cizimler.add(el); }
koyuMod.addEventListener('change', () => cizimler.forEach(el => { if (!el.isConnected) { izle.unobserve(el); cizimler.delete(el); } else if (el._w) el._ciz(el._w); }));
const olcek = (a, b, c, d) => v => c + (v - a) / (b - a || 1) * (d - c);
function tikler(a, b, n = 4) { const h = (b - a) / n, u = 10 ** Math.floor(Math.log10(h)), s = [1, 2, 2.5, 5, 10].map(x => x * u).find(x => x >= h); const r = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) r.push(+v.toFixed(6)); return r; }

/* Zaman çizgisi: [{y, v}] gerçek yıl aralıklarıyla */
function cizgi(el, seri, { b = '', h = 170 } = {}) {
  seri = seri.filter(p => p.v != null); if (seri.length < 2) { el.innerHTML = '<p class="not">Zaman serisi için yeterli yıl yok.</p>'; return; }
  ciz(el, w => {
    const s = 62, mn = Math.min(...seri.map(p => p.v)), mx = Math.max(...seri.map(p => p.v)), pay = (mx - mn) * .25 || mx * .05;
    const X = olcek(seri[0].y, seri.at(-1).y, 10, w - s), Y = olcek(mn - pay, mx + pay, h - 26, 10);
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(seri.map(p => p.y + ': ' + nf(p.v)).join(', '))}"><line class="izgara" x1="0" x2="${w}" y1="${h - 26}" y2="${h - 26}"/>
      <path d="M${seri.map(p => X(p.y).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L')}" fill="none" stroke="var(--kobalt)" stroke-width="2"/>
      ${seri.map((p, i) => `<g data-ip="<b>${p.y} sonu</b>${nf(p.v)} ${b}"><circle cx="${X(p.y)}" cy="${Y(p.v)}" r="14" fill="transparent"/><circle cx="${X(p.y)}" cy="${Y(p.v)}" r="4.5" fill="var(--kobalt)" stroke="var(--yuzey)" stroke-width="2"/></g>${i === 0 || i === seri.length - 1 || X(p.y) - X(seri[i - 1].y) > (i === 1 ? 54 : 38) && X(seri.at(-1).y) - X(p.y) > 38 ? `<text x="${X(p.y)}" y="${h - 8}" text-anchor="${i ? 'middle' : 'start'}">${p.y}</text>` : ''}`).join('')}
      <text class="guclu" x="${X(seri.at(-1).y) + 9}" y="${Y(seri.at(-1).v) + 5}">${nf(seri.at(-1).v)}</text></svg>`;
  });
}
/* Nüfus piramidi: erkek solda, kadın sağda */
function piramit(el, P) {
  const gr = VERI.piramit.gr, N = topla(P.e, x => x) + topla(P.k, x => x), mx = Math.max(...P.e, ...P.k) / N * 100;
  ciz(el, w => {
    const s = 19, h = gr.length * s + 46, o = w / 2, yr = o - 30, X = v => v / mx * (yr - 4);
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="Yaş piramidi: ${esc(gr.map((g, i) => `${g}: erkek ${nf(P.e[i])}, kadın ${nf(P.k[i])}`).join('; '))}"><text class="guclu" x="${o - 34}" y="13" text-anchor="end">Erkek</text><text class="guclu" x="${o + 34}" y="13">Kadın</text>
      ${gr.map((g, i) => { const y = 22 + (gr.length - 1 - i) * s, a = X(P.e[i] / N * 100), b = X(P.k[i] / N * 100); return `<g data-ip="<b>${g.replace('-', '–')} yaş</b>Erkek ${nf(P.e[i])}<br>Kadın ${nf(P.k[i])}<br>Nüfusun ${yuzde((P.e[i] + P.k[i]) / N * 100, 1)} kadarı"><rect x="0" y="${y}" width="${w}" height="${s}" fill="transparent"/><rect x="${o - 30 - a}" y="${y + 2}" width="${a}" height="${s - 4}" rx="2" fill="var(--kobalt)"/><rect x="${o + 30}" y="${y + 2}" width="${b}" height="${s - 4}" rx="2" fill="var(--mercan)"/><text x="${o}" y="${y + 14}" text-anchor="middle">${g.replace('-', '–')}</text></g>`; }).join('')}
      ${[mx > 4 ? 4 : 2].map(t => `<text x="${o - 30 - X(t)}" y="${h - 6}" text-anchor="middle">%${t}</text><text x="${o + 30 + X(t)}" y="${h - 6}" text-anchor="middle">%${t}</text>`).join('')}</svg>`;
  });
}
const HANET = [['h_tek', 'Tek kişi'], ['h_cift', 'Yalnızca eşler'], ['h_cocuklu', 'Eşler ve çocuklar'], ['h_tekebeveyn', 'Tek ebeveyn'], ['h_genis', 'Geniş aile'], ['h_diger', 'Diğer']];
const haneTip = i => `<div class="cubuk">${HANET.map(([k, a]) => `<span>${a}</span><i style="width:${i[k] / 55 * 100}%"></i><b>${yuzde(i[k], 1)}</b>`).join('')}</div>`;
/* Yatay çubuklar: [{ad, alt, v, url}] */
function cubuklar(veri, f, { mx } = {}) { mx ??= Math.max(...veri.map(d => Math.abs(d.v))); return `<div class="cubuk">${veri.map(d => `<a href="${d.url}">${esc(d.ad)}${d.alt ? `<small>${esc(d.alt)}</small>` : ''}</a><i class="${d.v < 0 || d.eksi ? 'eksi' : ''}" style="width:${Math.max(.6, Math.abs(d.v) / mx * 100)}%"></i><b>${f(d.v)}</b>`).join('')}</div>`; }

/* İlçe ilçe nokta şeridi: her nokta bir mahalle, çizgi ilçe değeri */
function seritler(el, k, { sira } = {}) {
  const g = gos.get(k), il = [...ILC].filter(i => i[k] != null).sort(sira || ((a, b) => b[k] - a[k]));
  const tum = KONUTLU.filter(m => m[k] != null), mn = Math.min(...tum.map(m => m[k])), mx = Math.max(...tum.map(m => m[k]));
  ciz(el, w => {
    const sol = w < 560 ? 104 : 126, sat = 23, H = il.length * sat + 34, X = olcek(mn, mx, sol + 6, w - 12), T = tikler(mn, mx, w < 560 ? 3 : 6), ist = istanbul(k);
    el.innerHTML = `<svg viewBox="0 0 ${w} ${H}" height="${H}" role="img" aria-label="${esc(g.ad)}, ilçelere göre mahalle dağılımı">
      ${T.map(t => `<line class="izgara" x1="${X(t)}" x2="${X(t)}" y1="20" y2="${H - 8}"/><text x="${X(t)}" y="12" text-anchor="middle">${esc(g.f(t))}</text>`).join('')}
      <line x1="${X(ist)}" x2="${X(ist)}" y1="20" y2="${H - 8}" stroke="var(--mercan)" stroke-width="1.5"/>
      ${il.map((i, s) => { const y = 34 + s * sat; return `<a href="#/ilce/${ilSlug(i.ilce)}"><text class="guclu" x="0" y="${y + 4}">${esc(i.ilce)}</text></a>` + tum.filter(m => m.ilce === i.ilce).map(m => `<circle data-nokta="${m.id}" cx="${X(m[k]).toFixed(1)}" cy="${y}" r="4" fill="var(--nokta)" fill-opacity=".62"/>`).join('') + `<line x1="${X(i[k])}" x2="${X(i[k])}" y1="${y - 8}" y2="${y + 8}" stroke="var(--murekkep)" stroke-width="2.5"/>`; }).join('')}</svg>`;
  });
  noktaOlaylari(el, k);
}
function noktaOlaylari(el, ...ks) {
  el.onpointermove = e => { const t = e.target.closest('[data-nokta]'); if (!t) return; const m = mahId.get(+t.dataset.nokta); ipucuGoster(e, `<b>${esc(m.ad)}, ${esc(m.ilce)}</b>${ks.map(k => esc(gos.get(k).kisa || gos.get(k).ad) + ': ' + deger(gos.get(k), m[k])).join('<br>')}`); };
  el.onpointerleave = ipucuGizle;
  el.onclick = e => { const t = e.target.closest('[data-nokta]'); if (t) location.hash = '#/mahalle/' + t.dataset.nokta; };
}
/* Saçılım */
function sacilim(el, kx, ky, { etiket = [], h = 430 } = {}) {
  const gx = gos.get(kx), gy = gos.get(ky), d = KONUTLU.filter(m => m[kx] != null && m[ky] != null && !(ky === 'hane' && m.hane > 5.5)), R = olcek(0, Math.sqrt(120000), 2, 15);
  const e = k => { const a = d.map(m => m[k]); return [Math.min(...a), Math.max(...a)]; };
  ciz(el, w => {
    const [x0, x1] = e(kx), [y0, y1] = e(ky), X = olcek(x0, x1, 44, w - 14), Y = olcek(y0, y1, h - 48, 14);
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${esc(gx.ad)} ile ${esc(gy.ad)} ilişkisi">
      ${tikler(y0, y1, 4).map(t => `<line class="izgara" x1="40" x2="${w}" y1="${Y(t)}" y2="${Y(t)}"/><text x="34" y="${Y(t) + 4}" text-anchor="end">${esc(gy.f(t))}</text>`).join('')}${tikler(x0, x1, w < 500 ? 4 : 6).map(t => `<text x="${X(t)}" y="${h - 26}" text-anchor="middle">${esc(gx.f(t))}</text>`).join('')}
      <text x="${w - 14}" y="${h - 6}" text-anchor="end" class="guclu">${esc(gx.ad)} →</text>
      ${d.map(m => `<circle data-nokta="${m.id}" cx="${X(m[kx]).toFixed(1)}" cy="${Y(m[ky]).toFixed(1)}" r="${R(Math.sqrt(m.nufus)).toFixed(1)}" fill="var(--nokta)" fill-opacity=".5" stroke="var(--yuzey)" stroke-width=".7"/>`).join('')}
      ${etiket.map(([il, ad, dx = 10, dy = 4, an = 'start']) => { const m = d.find(m => m.ilce === il && m.ad === ad); return m ? `<circle cx="${X(m[kx])}" cy="${Y(m[ky])}" r="5" fill="var(--mercan)" pointer-events="none"/><text class="guclu" x="${X(m[kx]) + dx}" y="${Y(m[ky]) + dy}" text-anchor="${an}" style="paint-order:stroke;stroke:var(--zemin);stroke-width:4px" pointer-events="none">${esc(ad)}</text>` : ''; }).join('')}</svg>`;
  });
  noktaOlaylari(el, kx, ky, 'nufus');
}
/* Yüzdelik şeridi: mahallenin İstanbul içindeki yeri */
function olcut(k, v, { ilce } = {}) {
  const g = gos.get(k); if (v == null) return '';
  const p = yuzdelik(k, v), I = k === 'nufus' ? null : istanbul(k), ip = I == null ? null : yuzdelik(k, I), ild = ilce ? ilcAd.get(ilce)[k] : null;
  const n = Math.round(p), soz = n >= 50 ? `mahallelerin ${yuzde(Math.min(99, n))} kadarından yüksek` : `mahallelerin ${yuzde(Math.min(99, 100 - n))} kadarından düşük`;
  return `<div class="olcut"><div><span data-ip="${esc(esc(g.ac))}<br>${esc(g.src)}, ${esc(g.yil)}">${esc(g.ad)}</span><b>${esc(deger(g, v))}</b></div><div class="serit" aria-hidden="true">${ip == null ? '' : `<u style="left:${ip}%"></u>`}<i style="left:${Math.max(2, Math.min(98, p))}%"></i></div><small>${soz}${I == null ? '' : ` · ${ild != null ? `ilçe ${esc(g.f(ild))} · ` : ''}İstanbul ${esc(g.f(I))}`}</small></div>`;
}
/* Bir demografik tipi gösteren küçük harita (canvas) */
function tipHarita(cv, t) {
  ciz(cv.parentElement, w => {
    const o = devicePixelRatio || 1, h = Math.round(w * .56); cv.width = w * o; cv.height = h * o; cv.style.height = h + 'px';
    const c = cv.getContext('2d'); c.scale(o, o); const st = getComputedStyle(document.documentElement), renk = ad => { cv.style.color = `var(${ad})`; return getComputedStyle(cv).color; };
    const X = olcek(27.96, 29.95, 0, w), kk = w / (29.95 - 27.96), mid = h / 2, Y = y => mid - (y - 41.17) * kk / Math.cos(41.1 * Math.PI / 180);
    const bos = renk('--veriyok'), dolu = renk('--kobalt');
    for (const f of GEOM.features) { c.fillStyle = f.properties.tip === t ? dolu : bos; c.strokeStyle = c.fillStyle; c.lineWidth = .4; c.beginPath(); for (const p of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) for (const r of p) { r.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.closePath(); } c.fill(); c.stroke(); }
  });
}
