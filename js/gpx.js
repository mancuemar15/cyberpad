// Rutas reales desde un archivo GPX, como los de Wikiloc: del recorrido con su altitud a etapas para la cinta.
import { clamp, dec, LIMIT } from './base.js';
import { PACES, paceAt } from './plan.js';

const SAMPLES = 160;                                       // puntos que se guardan para dibujar el perfil y el recorrido
const STAGE = 45;                                          // minutos por etapa, a ritmo firme y sin contar el calentamiento
const isPair = x => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite);

// Lo que se guarda: nombre, km, subida en metros, tramos reales [km, % de pendiente, también negativa], altitudes,
// recorrido y si se quitan las bajadas.
export const isRoute = x => !!x && typeof x.n === 'string' && x.n.length <= 80 && x.km > 0 && x.km <= 300 && x.up >= 0 && Number.isFinite(x.up) && (x.skip === undefined || typeof x.skip === 'boolean')
  && Array.isArray(x.k) && x.k.length > 0 && x.k.length <= 2000 && x.k.every(y => isPair(y) && y[0] > 0 && Math.abs(y[1]) <= 100)
  && Array.isArray(x.alt) && x.alt.length === SAMPLES && x.alt.every(Number.isFinite) && Array.isArray(x.xy) && x.xy.length === SAMPLES && x.xy.every(isPair);

function metres(a, b) {                                    // distancia entre dos puntos [latitud, longitud]
  const r = Math.PI / 180, y = Math.sin((b[0] - a[0]) * r / 2), x = Math.sin((b[1] - a[1]) * r / 2);
  return 12742e3 * Math.asin(Math.min(1, Math.sqrt(y * y + Math.cos(a[0] * r) * Math.cos(b[0] * r) * x * x)));
}

// Lee el archivo y devuelve el nombre y los puntos [latitud, longitud, altitud].
export function readGpx(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml'), all = n => [...doc.getElementsByTagNameNS('*', n)];
  if (all('parsererror').length || doc.documentElement.localName !== 'gpx') throw new Error('Ese archivo no es un GPX. En Wikiloc, al descargar la ruta, elige el formato GPX.');
  const points = (all('trkpt').length ? all('trkpt') : all('rtept')).map(p => {
    const ele = [...p.children].find(x => x.localName === 'ele')?.textContent.trim();
    return [parseFloat(p.getAttribute('lat')), parseFloat(p.getAttribute('lon')), ele ? Number(ele) : NaN];
  });
  const name = ['trk', 'rte', 'metadata'].map(n => all('name').find(x => x.parentNode.localName === n)?.textContent.trim()).find(Boolean);
  return { name: (name || 'Mi ruta').slice(0, 80), points };
}

// n valores a distancias iguales, a lo largo de una parte del recorrido.
function along({ q, d }, n, f) {
  let j = 0;
  return Array.from({ length: n }, (_, i) => { const m = d.at(-1) * i / (n - 1); while (j < d.length - 2 && d[j + 1] < m) j++; return f(q[j], q[j + 1], clamp((m - d[j]) / (d[j + 1] - d[j]), [0, 1])); });
}

// El GPS se equivoca varios metros en altitud y tiembla al pararse. Se descartan los puntos casi iguales, se suaviza la altitud en unos
// 100 m y se juntan los trozos con pendiente parecida, hasta que cada tramo cuenta algo.
export function toRoute({ name, points }) {
  const ok = points.filter(p => Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180), high = ok.filter(p => Number.isFinite(p[2]));
  if (ok.length < 2) throw new Error('Ese archivo no trae ningún recorrido.');
  if (high.length < ok.length / 2 || high.every(p => p[2] === high[0][2])) throw new Error('Ese archivo no trae la altitud, y sin ella no hay cuestas. Prueba con otra ruta.');
  // Partes seguidas del recorrido. Un salto muy largo para lo juntos que van los puntos es un trozo sin datos (GPS apagado, un viaje en
  // coche): no se ha caminado y no cuenta.
  const hops = high.slice(1).map((p, i) => metres(high[i], p)), usual = [...hops].sort((a, b) => a - b)[hops.length >> 1] || 0, jump = Math.max(1000, usual * 50);
  const parts = [{ q: [high[0]], d: [0] }]; let gap = 0;
  for (const p of high) {
    const { q, d } = parts.at(-1), m = metres(q.at(-1), p);
    if (m > jump) { gap += m; parts.push({ q: [p], d: [0] }); } else if (m >= 5) { q.push(p); d.push(d.at(-1) + m); }
  }
  const real = parts.filter(x => x.d.at(-1) >= 50), len = real.reduce((a, x) => a + x.d.at(-1), 0);
  if (len < 300) throw new Error('Esa ruta es demasiado corta.');
  if (len > 3e5) throw new Error('Esa ruta pasa de 300 km. Prueba con una parte.');

  const t = []; let up = 0;                                // trozos de unos 100 m: [metros, desnivel]
  for (const x of real) {
    const total = x.d.at(-1), n = Math.max(4, Math.round(total / 20) + 1), step = total / (n - 1);
    let alt = along(x, n, (a, b, f) => a[2] + (b[2] - a[2]) * f);
    alt = alt.map((_, i) => [-2, -1, 0, 1, 2].map(j => alt[clamp(i + j, [0, n - 1])]).sort((a, b) => a - b)[2]);   // un pico suelto no es una cuesta
    for (let pass = 0; pass < 2; pass++) { const a = alt; alt = a.map((_, i) => { const r = Math.min(3, i, n - 1 - i); let s = 0; for (let j = -r; j <= r; j++) s += a[i + j]; return s / (2 * r + 1); }); }
    alt.forEach((m, i) => { if (i) up += Math.max(0, m - alt[i - 1]); });
    const cut = Math.max(1, Math.round(100 / step)); for (let i = 0; i < n - 1; i += cut) { const e = Math.min(n - 1, i + cut); t.push([(e - i) * step, alt[e] - alt[i]]); }
    Object.assign(x, { total, alt });
  }
  while (t.length > 1) {                                   // junta los dos vecinos que menos se notan
    let best = 0, low = Infinity;
    for (let i = 0; i < t.length - 1; i++) { const [a, b] = [t[i], t[i + 1]], off = Math.abs(a[1] / a[0] - b[1] / b[0]) * a[0] * b[0] / (a[0] + b[0]), c = Math.min(a[0], b[0]) < 180 ? off / 10 - 10 : off; if (c < low) { low = c; best = i; } }
    if (low >= 3) break;                                   // 3 m de diferencia ya es otra cuesta
    t.splice(best, 2, [t[best][0] + t[best + 1][0], t[best][1] + t[best + 1][1]]);
  }
  const round = (x, f) => Math.round(x * 10 ** f) / 10 ** f, xy = [], alt = [];
  for (let i = 0; i < SAMPLES; i++) {
    let m = len * i / (SAMPLES - 1), x = 0; while (x < real.length - 1 && m > real[x].total) m -= real[x++].total;
    const { q, d, total, alt: a } = real[x], f = clamp(m / total, [0, 1]); let j = 0; while (j < d.length - 2 && d[j + 1] < m) j++;
    const g = clamp((m - d[j]) / (d[j + 1] - d[j]), [0, 1]);
    alt.push(Math.round(a[Math.round(f * (a.length - 1))])); xy.push([0, 1].map(c => round(q[j][c] + (q[j + 1][c] - q[j][c]) * g, 5)));
  }
  return { n: name, km: round(len / 1000, 2), up: Math.round(up), k: t.map(([m, h]) => [round(m / 1000, 3), round(h / m * 100, 1)]), alt, xy, gap: Math.round(gap / 1000) };
}

// La misma ruta da siempre el mismo identificador: añadirla dos veces no la duplica.
export function routeId(r) {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of JSON.stringify([r.km, r.alt, r.xy])) { a = Math.imul(a ^ c.charCodeAt(0), 2654435761); b = Math.imul(b ^ c.charCodeAt(0), 1597334677); }
  return ((a >>> 0) * 2097152 + ((b >>> 0) & 2097151)).toString(36).padStart(8, '0');
}

const isDown = g => g < -1;

// Divide la ruta en etapas parecidas. La cinta no baja de 0 ni pasa de 14 %, y solo admite cuestas enteras: lo que se pierde al redondear
// un tramo se compensa en el siguiente, para que la subida total cuadre. Con skip no se hacen las bajadas.
export function stages(r) {
  let debt = 0, pos = 0;
  const every = r.k.map(([km, g]) => {
    const want = clamp(g, LIMIT.inc), inc = want ? Math.round(clamp(want + clamp(debt / km / 10, [-1, 1]), LIMIT.inc)) : 0;
    if (want) debt += (want - inc) * km * 10;
    return { km, inc, min: km / paceAt(PACES[1][1], inc) * 60, at: (pos += km) - km, down: isDown(g) };
  });
  const some = every.filter(x => !x.down), t = r.skip && some.length ? some : every;
  const all = t.reduce((a, x) => a + x.min, 0), n = Math.max(1, Math.ceil(all / STAGE - .2)), goal = all / n, out = [[]]; let left = goal;
  for (const x of t) {
    let { km, min, at } = x;
    while (out.length < n && min > left + 2) {             // cabe solo una parte; un resto de menos de 2 minutos no abre etapa
      if (left > 2) { const part = km * left / min; out.at(-1).push({ km: part, inc: x.inc, at }); km -= part; at += part; min -= left; }
      out.push([]); left = goal;
    }
    out.at(-1).push({ km, inc: x.inc, at }); left -= min;
  }
  return out.filter(l => l.length).map(l => {
    const k = []; for (const x of l) if (k.at(-1)?.[1] === x.inc) k.at(-1)[0] += x.km; else k.push([x.km, x.inc]);
    return { from: l[0].at, to: l.at(-1).at + l.at(-1).km, k };
  });
}

// Con la misma forma que las rutas de plan.js.
export function asGroup(id, r) {
  const all = stages(r), steep = r.k.some(x => x[1] > LIMIT.inc[1]);
  const note = `El desnivel es el de tu archivo.${!hasDown(r) ? '' : r.skip ? ' Las bajadas están quitadas.' : ' Las bajadas van en llano, porque la cinta no baja.'}${steep ? ` Lo que pasa del ${LIMIT.inc[1]} % se queda en ${LIMIT.inc[1]} %.` : ''}`;
  return [`${r.n}, ${dec(r.km, 1)} km`, all.map((s, i) => ({
    id: `${id}-${r.skip ? 's' : ''}${i + 1}`, own: id, from: s.from, to: s.to, k: s.k, exact: true, n: all.length > 1 ? `${r.n}: etapa ${i + 1} de ${all.length}` : r.n,
    s: all.length > 1 ? `Etapa ${i + 1}, del km ${dec(s.from, 1)} al ${dec(s.to, 1)}` : 'Ruta entera', why: note,
  }))];
}
export const hasDown = r => r.k.some(x => isDown(x[1])) && r.k.some(x => !isDown(x[1]));
