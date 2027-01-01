/* Ana harita: MapLibre + OpenFreeMap altlığı, mahalle/ilçe katmanı */
'use strict';
const katman = n => topojson.feature(GEO, GEO.objects[n]);
const GEOM = katman('m'), GEOI = katman('i');
for (const f of GEOM.features) { const m = mahId.get(f.properties.id); f.id = m.id; f.properties = { id: m.id, tip: m.tip }; for (const g of GOS) if (m[g.k] != null && (m.nufus >= 200 || ['nufus', 'cocuk', 'rayli_km', 'metrobus_km', 'yesil_alan', 'durak_km2'].includes(g.k))) f.properties[g.k] = m[g.k]; }
GEOI.features.forEach((f, i) => { const il = ilcAd.get(f.properties.ilce); f.id = i + 1; f.properties = { ilce: il.ilce }; for (const g of GOS) if (il[g.k] != null) f.properties[g.k] = il[g.k]; });
const H = { harita: null, g: 'ortanca_yas', duzey: 'mahalle', secili: null, hazir: false };
const sinir = ozellikler => { let a = 180, b = 90, c = -180, d = -90; const gez = k => typeof k[0] === 'number' ? (a = Math.min(a, k[0]), c = Math.max(c, k[0]), b = Math.min(b, k[1]), d = Math.max(d, k[1])) : k.forEach(gez); ozellikler.forEach(f => gez(f.geometry.coordinates)); return [[a, b], [c, d]]; };
const GENEL = [[28.45, 40.84], [29.45, 41.25]];

function haritaRenk() {
  const g = gos.get(H.g), ilce = H.duzey === 'ilce', kayit = ilce ? ILC : KONUTLU, es = esikler(g, kayit), r = renkler(g, es.length + 1);
  const cs = (() => { const d = document.createElement('i'); d.style.color = 'var(--veriyok)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })();
  const bosrenk = koyuMod.matches ? '#262b36' : '#eceef2';
  const boya = ['case', ['has', g.k], es.length ? ['step', ['get', g.k], r[0], ...es.flatMap((e, i) => [e, r[i + 1]])] : r[0], bosrenk];
  if (H.hazir) { H.harita.setPaintProperty(ilce ? 'i-dolgu' : 'm-dolgu', 'fill-color', boya); H.harita.setLayoutProperty('m-dolgu', 'visibility', ilce ? 'none' : 'visible'); H.harita.setLayoutProperty('m-cizgi', 'visibility', ilce ? 'none' : 'visible'); H.harita.setLayoutProperty('i-dolgu', 'visibility', ilce ? 'visible' : 'none'); H.harita.setLayoutProperty('m-secili', 'visibility', ilce ? 'none' : 'visible'); }
  const var_ = kayit.filter(x => x[g.k] != null).length;
  $('#lejant').innerHTML = `<h2>${esc(g.ad)}</h2><p>${esc(g.src)} · ${esc(g.yil)}${g.b ? ' · ' + esc(g.b) : ''}</p><div class="basamak" aria-hidden="true">${r.map((c, i) => `<i style="background:${c}">${i < es.length ? `<span>${esc(g.f(es[i]))}</span>` : ''}</i>`).join('')}</div><p class="ackl">${esc(g.ac)} ${ilce && g.ia ? 'İlçe değeri: ' + esc(g.ia) + '.' : ''}</p>${!ilce && var_ < 900 ? `<p>Gri alanlarda veri yok (${nf(var_)} mahallede var).</p>` : ''}`;
}
function katmanlariEkle() {
  const M = H.harita, koyu = koyuMod.matches, sb = M.getStyle().layers, son = sb.findLastIndex(l => l.type !== 'symbol'), once = sb[son + 1]?.id, yol = koyu ? '#0d121c' : '#ffffff';
  for (const l of sb) if (l.type === 'symbol' && l.layout?.['text-field']) { M.setPaintProperty(l.id, 'text-color', koyu ? '#ffffff' : '#1a2338'); M.setPaintProperty(l.id, 'text-halo-color', koyu ? 'rgba(10,14,24,.85)' : 'rgba(255,255,255,.85)'); M.setPaintProperty(l.id, 'text-halo-width', 1.4); }
  M.addSource('m', { type: 'geojson', data: GEOM }); M.addSource('i', { type: 'geojson', data: GEOI });
  M.addLayer({ id: 'm-dolgu', type: 'fill', source: 'm', paint: { 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10, .93, 14, .68] } }, once);
  M.addLayer({ id: 'i-dolgu', type: 'fill', source: 'i', layout: { visibility: 'none' }, paint: { 'fill-opacity': .88 } }, once);
  M.addLayer({ id: 'm-cizgi', type: 'line', source: 'm', paint: { 'line-color': yol, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, .25, 13, 1.2], 'line-opacity': .8 } }, once);
  M.addLayer({ id: 'i-cizgi', type: 'line', source: 'i', paint: { 'line-color': koyu ? '#dfe7f7' : '#141b2c', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, .5, 13, 1.8], 'line-opacity': .6 } }, once);
  M.addSource('ray', { type: 'geojson', data: { type: 'FeatureCollection', features: VERI.rayli.hatlar.map(h => ({ type: 'Feature', properties: { hat: h.hat, brt: h.mod === 'brt' ? 1 : 0 }, geometry: { type: 'LineString', coordinates: h.c } })) } });
  M.addSource('ist', { type: 'geojson', data: { type: 'FeatureCollection', features: VERI.rayli.istasyonlar.map(s => ({ type: 'Feature', properties: { ad: s.ad, hat: s.hat }, geometry: { type: 'Point', coordinates: [s.x, s.y] } })) } });
  const gor = H.ray ? 'visible' : 'none';
  M.addLayer({ id: 'ray', type: 'line', source: 'ray', layout: { visibility: gor, 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': koyu ? '#ffd9cd' : '#8c2a14', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.2, 14, 4] } }, once);
  M.addLayer({ id: 'ist', type: 'circle', source: 'ist', minzoom: 10.5, layout: { visibility: gor }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10.5, 2, 14, 5], 'circle-color': '#fff', 'circle-stroke-color': '#8c2a14', 'circle-stroke-width': 1.5 } });
  M.addLayer({ id: 'm-uzeri', type: 'line', source: 'm', filter: ['==', ['get', 'id'], -1], paint: { 'line-color': koyu ? '#fff' : '#141b2c', 'line-width': 2 } });
  M.addLayer({ id: 'm-secili', type: 'line', source: 'm', filter: ['==', ['get', 'id'], -1], paint: { 'line-color': koyu ? '#ff9c7e' : '#d9472b', 'line-width': 3.5 } });
  H.hazir = true; haritaRenk(); secimCiz();
}
function secimCiz() { if (H.hazir) H.harita.setFilter('m-secili', ['==', ['get', 'id'], H.secili ?? -1]); }
async function haritaKur() {
  if (H.harita) { H.harita.resize(); return; }
  const bos = () => ({ version: 8, sources: {}, layers: [{ id: 'zemin', type: 'background', paint: { 'background-color': koyuMod.matches ? '#0c1018' : '#d5dfec' } }] });
  const stil = async () => { try { const r = await fetch('https://tiles.openfreemap.org/styles/' + (koyuMod.matches ? 'dark' : 'positron'), { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw 0; return await r.json(); } catch { return bos(); } };
  H.harita = 1; const s = await stil();
  try {
    const M = H.harita = new maplibregl.Map({ container: 'harita', style: s, bounds: GENEL, fitBoundsOptions: { padding: 8 }, minZoom: 7.5, maxZoom: 16, maxBounds: [[26.9, 40.2], [31, 42]], dragRotate: false, pitchWithRotate: false, attributionControl: { compact: false, customAttribution: s.sources && Object.keys(s.sources).length ? undefined : '© OpenStreetMap katkıda bulunanlar' }, locale: { 'NavigationControl.ZoomIn': 'Yakınlaştır', 'NavigationControl.ZoomOut': 'Uzaklaştır', 'GeolocateControl.FindMyLocation': 'Konumumu bul', 'AttributionControl.ToggleAttribution': 'Atıfları göster' } });
    M.touchZoomRotate.disableRotation(); M.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right'); M.addControl(new maplibregl.GeolocateControl({ fitBoundsOptions: { maxZoom: 13.5 } }), 'top-right');
    M.on('style.load', () => { H.hazir = false; katmanlariEkle(); });
    const ip = $('#harita-ipucu');
    for (const l of ['m-dolgu', 'i-dolgu']) {
      M.on('mousemove', l, e => { const p = e.features[0].properties, g = gos.get(H.g), ilce = l[0] === 'i', x = ilce ? ilcAd.get(p.ilce) : mahId.get(p.id); M.getCanvas().style.cursor = 'pointer'; if (!ilce) M.setFilter('m-uzeri', ['==', ['get', 'id'], p.id]);
        ip.innerHTML = `<b>${esc(ilce ? x.ilce : x.ad)}${ilce ? '' : `, ${esc(x.ilce)}`}</b>${esc(g.kisa || g.ad)}: ${esc(deger(g, x[g.k]))}`; ip.hidden = false; const W = $('.harita-kap').clientWidth; ip.style.left = Math.min(e.point.x + 14, W - ip.offsetWidth - 8) + 'px'; ip.style.top = (e.point.y + 16) + 'px'; });
      M.on('mouseleave', l, () => { ip.hidden = true; M.getCanvas().style.cursor = ''; M.setFilter('m-uzeri', ['==', ['get', 'id'], -1]); });
      M.on('click', l, e => { const p = e.features[0].properties; if (l[0] === 'i') location.hash = '#/harita/ilce/' + ilSlug(p.ilce); else location.hash = '#/harita/' + p.id; ip.hidden = true; });
    }
    koyuMod.addEventListener('change', async () => M.setStyle(await stil()));
    if (H.bekleyen) { const b = H.bekleyen; H.bekleyen = null; M.once('load', b); }
  } catch { H.harita = null; const h = $('#harita-hata'); h.hidden = false; h.innerHTML = 'Bu tarayıcı haritayı çizemedi (WebGL kapalı olabilir). Bütün veriler <a href="#/tablo">tabloda</a> ve mahalle sayfalarında duruyor.'; }
}
function odakla(ozellik, z = 14) { const f = () => H.harita.fitBounds(sinir(ozellik), { padding: 50, maxZoom: z, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 700 }); if (H.harita?.fitBounds) f(); else H.bekleyen = f; }

function gostergePaneli() {
  const p = $('#gosterge-panel');
  p.innerHTML = `<h1>961 mahallede İstanbul</h1><p class="giris">Bir gösterge seçin, haritada mahalleye dokunun.</p><div class="ikili" role="group" aria-label="Harita düzeyi"><button type="button" data-d="mahalle">Mahalle</button><button type="button" data-d="ilce">İlçe</button></div>
  <div class="gos"><select id="gos-sec" aria-label="Gösterge">${GRUPLAR.map(g => `<optgroup label="${g}">${GOS.filter(x => x.g === g).map(x => `<option value="${x.k}">${esc(x.ad)}</option>`).join('')}</optgroup>`).join('')}</select>${GRUPLAR.map(g => `<h3>${g}</h3>${GOS.filter(x => x.g === g).map(x => `<button type="button" data-g="${x.k}">${esc(x.kisa || x.ad)}</button>`).join('')}`).join('')}</div>
  <label class="ray-sec" style="display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer"><input type="checkbox" id="ray-ac" style="width:20px;height:20px;accent-color:var(--kobalt)">Raylı hatları göster</label>`;
  const tazele = () => { $$('[data-g]', p).forEach(b => b.setAttribute('aria-pressed', b.dataset.g === H.g)); $$('[data-d]', p).forEach(b => b.setAttribute('aria-pressed', b.dataset.d === H.duzey)); $('#gos-sec').value = H.g; };
  const sec = k => { H.g = k; if (gos.get(k).sadeceIlce) H.duzey = 'ilce'; tazele(); haritaRenk(); if (!H.secili && !H.ilce) genelKart(); };
  p.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) sec(b.dataset.g); if (b.dataset.d) { H.duzey = b.dataset.d; tazele(); haritaRenk(); if (!H.secili && !H.ilce) genelKart(); } };
  $('#gos-sec').onchange = e => sec(e.target.value);
  $('#ray-ac').onchange = e => { H.ray = e.target.checked; if (H.hazir) for (const l of ['ray', 'ist']) H.harita.setLayoutProperty(l, 'visibility', H.ray ? 'visible' : 'none'); };
  tazele();
}
function genelKart() {
  const g = gos.get(H.g), ilce = H.duzey === 'ilce', a = (ilce ? ILC : MAH.filter(m => m.nufus >= (g.k === 'nufus' ? 0 : 2000))).filter(x => x[g.k] != null).sort((x, y) => y[g.k] - x[g.k]);
  const sat = x => `<li><a href="${ilce ? '#/harita/ilce/' + ilSlug(x.ilce) : '#/harita/' + x.id}"><span>${esc(ilce ? x.ilce : x.ad)}${ilce ? '' : ` <small>${esc(x.ilce)}</small>`}</span><b>${esc(g.f(x[g.k]))}</b></a></li>`;
  $('#detay').innerHTML = `<h2>${esc(g.ad)}</h2><div class="buyuk"><b>${esc(g.f(istanbul(g.k)))}</b><span>${esc(g.b)}<br>İstanbul geneli</span></div>
   <h3 style="margin-top:18px">En yüksek</h3><ol class="liste">${a.slice(0, 7).map(sat).join('')}</ol><h3 style="margin-top:18px">En düşük</h3><ol class="liste">${a.slice(-7).reverse().map(sat).join('')}</ol>${ilce ? '' : '<p class="not" style="margin-top:12px">Listeye 2.000 kişiden kalabalık mahalleler girer.</p>'}`;
}
