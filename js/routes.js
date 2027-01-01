// Rutas propias: añadirlas desde un GPX, dibujar su perfil de altitud y quitarlas.
import { soon } from './account.js';
import { $, dec, num } from './base.js';
import { mark } from './days.js';
import { asGroup, hasDown, readGpx, routeId, toRoute } from './gpx.js';
import { drawPage } from './screen.js';
import { S } from './state.js';
import { keep, me } from './store.js';

// Las que no se han quitado, de la más nueva a la más antigua, con la misma forma que las de plan.js.
export const ownRoutes = () => Object.entries(me.routes).filter(x => x[1].v).sort((a, b) => b[1].at - a[1].at).map(([id, x]) => asGroup(id, x.v));
const current = () => ownRoutes().flatMap(g => g[1]).find(x => x.id === me.r);
function save(id, v) { me.routes[id] = { at: Math.max(Date.now(), (me.routes[id]?.at || 0) + 1), v }; mark('routes', id); keep(); soon(0); }

// Perfil y recorrido de la ruta entera, con la etapa elegida resaltada. Sin etapa propia, no se ve.
export function drawOwn(id) {
  const o = ownRoutes().flatMap(g => g[1]).find(x => x.id === id), r = o && me.routes[o.own].v; $('own').hidden = !o; if (!o) return;
  const last = r.alt.length - 1, at = km => Math.max(0, Math.min(last, Math.round(km / r.km * last))), a = at(o.from), b = Math.max(a + 1, at(o.to));
  const low = Math.min(...r.alt), high = Math.max(...r.alt), y = m => 96 - (m - low) / Math.max(40, high - low) * 88;
  const area = (i, j) => `M${i / last * 160} 100${r.alt.slice(i, j + 1).map((m, n) => `L${(i + n) / last * 160} ${y(m).toFixed(1)}`).join('')}L${j / last * 160} 100Z`;
  $('altall').setAttribute('d', area(0, last)); $('altnow').setAttribute('d', area(a, b));
  const lat = r.xy.map(p => p[0]), lon = r.xy.map(p => p[1]), top = Math.max(...lat), left = Math.min(...lon), w = Math.cos(top * Math.PI / 180), size = Math.max(top - Math.min(...lat), (Math.max(...lon) - left) * w, 1e-6);
  const line = (i, j) => r.xy.slice(i, j + 1).map(p => `${((p[1] - left) * w / size * 100).toFixed(1)},${((top - p[0]) / size * 100).toFixed(1)}`).join(' ');
  $('mapall').setAttribute('points', line(0, last)); $('mapnow').setAttribute('points', line(a, b));
  $('skipdown').hidden = !hasDown(r); $('skipdown').textContent = `Bajadas: ${r.skip ? 'quitadas' : 'en llano'}`;
  $('altmsg').textContent = `La ruta entera: ${dec(r.km, 1)} km y ${num(r.up)} m de subida, entre ${num(low)} y ${num(high)} m de altitud. En esta etapa, del km ${dec(o.from, 1)} al ${dec(o.to, 1)}.`;
}

let sure = 0;
export function init() {
  const tell = t => { $('gpxmsg').textContent = t; };
  $('addroute').onclick = () => $('gpx').click();
  $('gpx').onchange = async () => {
    const file = $('gpx').files[0]; $('gpx').value = ''; if (!file) return;
    tell('Leyendo…');
    try {
      if (file.size > 3e7) throw new Error('Ese archivo es demasiado grande.');
      const { gap, ...r } = toRoute(readGpx(await file.text())), id = routeId(r); save(id, r); const n = asGroup(id, r)[1].length;
      tell(`Añadida: ${r.n}, ${dec(r.km, 1)} km y ${num(r.up)} m de subida${n > 1 ? `, en ${n} etapas` : ''}.${gap ? ` El archivo tenía ${gap} km sin datos, que no cuentan.` : ''}`); drawPage();
    } catch (e) { tell(e.message); }
  };
  $('skipdown').onclick = () => {                          // cambian las etapas: se sigue por la primera que empiece cerca de donde estaba
    const o = current(); if (!o) return; const r = { ...me.routes[o.own].v, skip: !me.routes[o.own].v.skip }, all = asGroup(o.own, r)[1];
    save(o.own, r); me.r = (all.find(x => x.to > o.from) || all[0]).id; keep(); drawPage();
  };
  $('delroute').onclick = () => {                          // dos toques, como arrancar
    if (Date.now() - sure > 4000) { sure = Date.now(); $('delroute').textContent = 'Toca otra vez para quitarla'; setTimeout(() => { $('delroute').textContent = 'Quitar esta ruta'; }, 4000); return; }
    sure = 0; $('delroute').textContent = 'Quitar esta ruta'; const o = current(); if (!o) return;
    save(o.own, null); me.r = 'c1'; S.routeOpen = false; keep(); tell('Ruta quitada. Las sesiones que hiciste con ella se conservan.'); drawPage(); scrollTo(0, 0);
  };
}
