// Rutas desde un archivo GPX, como los de Wikiloc: del recorrido con su altitud a etapas para la cinta.
import { dec, num } from './format.ts';
import { clamp, LIMIT } from './limits.ts';
import type { Group, Slope } from './routes.ts';
import { FIRM, paceAt } from './routes.ts';

const SAMPLES = 160;                                       // puntos que se guardan para dibujar el perfil y el recorrido
const STAGE = 45;                                          // minutos por etapa, a ritmo firme y sin contar el calentamiento

// Lo que se guarda: nombre, km, subida en metros, tramos reales [km, % de pendiente, también negativa], altitudes, recorrido y si se
// quitan las bajadas.
export interface Route { n: string; km: number; up: number; k: readonly Slope[]; alt: readonly number[]; xy: readonly Place[]; skip?: boolean }
export type Place = readonly [lat: number, lon: number];
export type Point = readonly [lat: number, lon: number, ele: number];

const isNumbers = (x: unknown): x is number[] => Array.isArray(x) && x.every(Number.isFinite), isPairs = (x: unknown): x is [number, number][] => Array.isArray(x) && x.every(y => isNumbers(y) && y.length === 2);
export function isRoute(x: unknown): x is Route {
  if (!x || typeof x !== 'object') return false;
  const { n, km, up, k, alt, xy, skip } = x as Record<string, unknown>;
  return typeof n === 'string' && n.length <= 80 && typeof km === 'number' && km > 0 && km <= 300 && typeof up === 'number' && up >= 0 && Number.isFinite(up) && (skip === undefined || typeof skip === 'boolean')
    && isPairs(k) && k.length > 0 && k.length <= 2000 && k.every(y => y[0] > 0 && Math.abs(y[1]) <= 100) && isNumbers(alt) && alt.length === SAMPLES && isPairs(xy) && xy.length === SAMPLES;
}

const at = <T>(a: readonly T[], i: number): T => { const x = a.at(i); if (x === undefined) throw new RangeError(`no hay elemento ${i}`); return x; };
function metres(a: Point, b: Point) {                      // distancia entre dos puntos
  const r = Math.PI / 180, y = Math.sin((b[0] - a[0]) * r / 2), x = Math.sin((b[1] - a[1]) * r / 2);
  return 12742e3 * Math.asin(Math.min(1, Math.sqrt(y * y + Math.cos(a[0] * r) * Math.cos(b[0] * r) * x * x)));
}

// Lee el archivo y devuelve el nombre y los puntos.
export function readGpx(text: string): { name: string; points: Point[] } {
  const doc = new DOMParser().parseFromString(text, 'application/xml'), all = (n: string) => [...doc.getElementsByTagNameNS('*', n)];
  if (all('parsererror').length || doc.documentElement.localName !== 'gpx') throw new Error('Ese archivo no es un GPX. En Wikiloc, al descargar la ruta, elige el formato GPX.');
  const points = (all('trkpt').length ? all('trkpt') : all('rtept')).map((p): Point => {
    const ele = [...p.children].find(x => x.localName === 'ele')?.textContent.trim(), place = (k: string) => parseFloat(p.getAttribute(k) ?? '');
    return [place('lat'), place('lon'), ele ? Number(ele) : NaN];
  });
  const name = ['trk', 'rte', 'metadata'].map(n => all('name').find(x => x.parentElement?.localName === n)?.textContent.trim()).find(Boolean);
  return { name: (name ?? 'Mi ruta').slice(0, 80), points };
}

interface Part { q: Point[]; d: number[] }                 // puntos y metros acumulados
// n valores a distancias iguales, a lo largo de una parte del recorrido.
function along<T>({ q, d }: Part, n: number, f: (a: Point, b: Point, x: number) => T) {
  let j = 0;
  return Array.from({ length: n }, (_, i) => { const m = at(d, -1) * i / (n - 1); while (j < d.length - 2 && at(d, j + 1) < m) j++; return f(at(q, j), at(q, j + 1), clamp((m - at(d, j)) / (at(d, j + 1) - at(d, j)), [0, 1])); });
}

// El GPS se equivoca varios metros en altitud y tiembla al pararse. Se descartan los puntos casi iguales, se suaviza la altitud en unos
// 100 m y se juntan los trozos con pendiente parecida, hasta que cada tramo cuenta algo.
export function toRoute({ name, points }: { name: string; points: readonly Point[] }): Route & { gap: number } {
  const ok = points.filter(p => Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180), high = ok.filter(p => Number.isFinite(p[2])), first = high[0];
  if (ok.length < 2) throw new Error('Ese archivo no trae ningún recorrido.');
  if (!first || high.length < ok.length / 2 || high.every(p => p[2] === first[2])) throw new Error('Ese archivo no trae la altitud, y sin ella no hay cuestas. Prueba con otra ruta.');
  // Partes seguidas del recorrido. Un salto muy largo para lo juntos que van los puntos es un trozo sin datos (GPS apagado, un viaje en
  // coche): no se ha caminado y no cuenta.
  const hops = high.slice(1).map((p, i) => metres(at(high, i), p)), usual = [...hops].sort((a, b) => a - b)[hops.length >> 1] ?? 0, jump = Math.max(1000, usual * 50);
  const parts: [Part, ...Part[]] = [{ q: [first], d: [0] }]; let gap = 0;
  for (const p of high) {
    const { q, d } = at(parts, -1), m = metres(at(q, -1), p);
    if (m > jump) { gap += m; parts.push({ q: [p], d: [0] }); } else if (m >= 5) { q.push(p); d.push(at(d, -1) + m); }
  }
  const real = parts.filter(x => at(x.d, -1) >= 50), len = real.reduce((a, x) => a + at(x.d, -1), 0);
  if (len < 300) throw new Error('Esa ruta es demasiado corta.');
  if (len > 3e5) throw new Error('Esa ruta pasa de 300 km. Prueba con una parte.');

  const t: (readonly [metres: number, rise: number])[] = []; let up = 0;   // trozos de unos 100 m
  const smooth = real.map(x => {
    const all = at(x.d, -1), n = Math.max(4, Math.round(all / 20) + 1), step = all / (n - 1);
    const raw = along(x, n, (a, b, f) => a[2] + (b[2] - a[2]) * f);
    let alt = raw.map((_, i) => at([-2, -1, 0, 1, 2].map(j => at(raw, clamp(i + j, [0, n - 1]))).sort((a, b) => a - b), 2));   // un pico suelto no es una cuesta
    for (let pass = 0; pass < 2; pass++) { const a = alt; alt = a.map((_, i) => { const r = Math.min(3, i, n - 1 - i); let s = 0; for (let j = -r; j <= r; j++) s += at(a, i + j); return s / (2 * r + 1); }); }
    alt.forEach((m, i) => { if (i) up += Math.max(0, m - at(alt, i - 1)); });
    const cut = Math.max(1, Math.round(100 / step)); for (let i = 0; i < n - 1; i += cut) { const e = Math.min(n - 1, i + cut); t.push([(e - i) * step, at(alt, e) - at(alt, i)]); }
    return { ...x, all, alt };
  });
  while (t.length > 1) {                                   // junta los dos vecinos que menos se notan
    let best = 0, low = Infinity;
    for (let i = 0; i < t.length - 1; i++) { const a = at(t, i), b = at(t, i + 1), off = Math.abs(a[1] / a[0] - b[1] / b[0]) * a[0] * b[0] / (a[0] + b[0]), c = Math.min(a[0], b[0]) < 180 ? off / 10 - 10 : off; if (c < low) { low = c; best = i; } }
    if (low >= 3) break;                                   // 3 m de diferencia ya es otra cuesta
    const a = at(t, best), b = at(t, best + 1); t.splice(best, 2, [a[0] + b[0], a[1] + b[1]]);
  }
  const round = (x: number, f: number) => Math.round(x * 10 ** f) / 10 ** f, xy: Place[] = [], alt: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    let m = len * i / (SAMPLES - 1), x = 0; while (x < smooth.length - 1 && m > at(smooth, x).all) m -= at(smooth, x++).all;
    const { q, d, all, alt: a } = at(smooth, x), f = clamp(m / all, [0, 1]); let j = 0; while (j < d.length - 2 && at(d, j + 1) < m) j++;
    const g = clamp((m - at(d, j)) / (at(d, j + 1) - at(d, j)), [0, 1]), from = at(q, j), to = at(q, j + 1);
    alt.push(Math.round(at(a, Math.round(f * (a.length - 1))))); xy.push([round(from[0] + (to[0] - from[0]) * g, 5), round(from[1] + (to[1] - from[1]) * g, 5)]);
  }
  return { n: name, km: round(len / 1000, 2), up: Math.round(up), k: t.map(([m, h]): Slope => [round(m / 1000, 3), round(h / m * 100, 1)]), alt, xy, gap: Math.round(gap / 1000) };
}

// La misma ruta da siempre el mismo identificador: añadirla dos veces no la duplica.
export function routeId(r: Route) {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of JSON.stringify([r.km, r.alt, r.xy])) { a = Math.imul(a ^ c.charCodeAt(0), 2654435761); b = Math.imul(b ^ c.charCodeAt(0), 1597334677); }
  return ((a >>> 0) * 2097152 + ((b >>> 0) & 2097151)).toString(36).padStart(8, '0');
}

const isDown = (grade: number) => grade < -1;
export const hasDown = (r: Route) => r.k.some(x => isDown(x[1])) && r.k.some(x => !isDown(x[1]));

// La cuesta que se manda a la cinta en cada rampa. Solo admite números enteros, de 0 a 14: lo que se pierde al redondear una se compensa en
// la siguiente, para que la subida total cuadre.
export function inclines(r: Pick<Route, 'k'>): number[] {
  let debt = 0;
  return r.k.map(([km, g]) => {
    const want = clamp(g, LIMIT.inc), inc = want ? Math.round(clamp(want + clamp(debt / km / 10, [-1, 1]), LIMIT.inc)) : 0;
    if (want) debt += (want - inc) * km * 10;
    return inc;
  });
}

// Divide la ruta en etapas parecidas. Con skip no se hacen las bajadas.
export function stages(r: Route): { from: number; to: number; k: Slope[] }[] {
  let pos = 0; const incs = inclines(r);
  const every = r.k.map(([km, g], i) => { const inc = at(incs, i); return { km, inc, min: km / paceAt(FIRM, inc) * 60, at: (pos += km) - km, down: isDown(g) }; });
  const some = every.filter(x => !x.down), t = r.skip && some.length ? some : every;
  const all = t.reduce((a, x) => a + x.min, 0), n = Math.max(1, Math.ceil(all / STAGE - .2)), goal = all / n;
  const out: { km: number; inc: number; at: number }[][] = [[]]; let left = goal;
  for (const x of t) {
    let { km, min, at: start } = x;
    while (out.length < n && min > left + 2) {             // cabe solo una parte; un resto de menos de 2 minutos no abre etapa
      if (left > 2) { const part = km * left / min; at(out, -1).push({ km: part, inc: x.inc, at: start }); km -= part; start += part; min -= left; }
      out.push([]); left = goal;
    }
    at(out, -1).push({ km, inc: x.inc, at: start }); left -= min;
  }
  return out.filter(l => l.length).map(l => {
    const k: [number, number][] = []; for (const x of l) { const last = k.at(-1); if (last?.[1] === x.inc) last[0] += x.km; else k.push([x.km, x.inc]); }
    return { from: at(l, 0).at, to: at(l, -1).at + at(l, -1).km, k };
  });
}

// Con la misma forma que las rutas que trae la web.
export function asGroup(id: string, r: Route): Group {
  const all = stages(r), many = all.length > 1, steep = r.k.some(x => x[1] > LIMIT.inc[1]);
  const why = `El desnivel es el de tu archivo.${!hasDown(r) ? '' : r.skip ? ' Las bajadas están quitadas.' : ' Las bajadas van en llano, porque la cinta no baja.'}${steep ? ` Lo que pasa del ${LIMIT.inc[1]} % se queda en ${LIMIT.inc[1]} %.` : ''}`;
  return { id, name: r.n, about: `Entre ${num(Math.min(...r.alt))} y ${num(Math.max(...r.alt))}\u00a0m de altitud`, stages: all.map((s, i) => ({
    id: `${id}-${r.skip ? 's' : ''}${i + 1}`, own: id, from: s.from, to: s.to, k: s.k, exact: true, n: many ? `${r.n}: etapa ${i + 1} de ${all.length}` : r.n,
    title: many ? `Del km ${dec(s.from, 1)} al ${dec(s.to, 1)}` : 'Ruta entera', why,
  })) };
}
