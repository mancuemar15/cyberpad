// Entrenos, rutas, modo trabajar y calorías. Lógica pura: no toca ni la página ni la cinta.
import { clamp, dec, LIMIT } from './base.js';

// Intensidad estimada con la fórmula de caminar del ACSM. 1 MET = estar sentado en reposo.
export const met = (kmh, inc) => (kmh * 1000 / 60 * (.1 + 1.8 * inc / 100) + 3.5) / 3.5;
const rnd = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const WARM = [[3, 3, 0], [3, 4, 1]], COOL = [[2, 3.5, 1], [2, 2.5, 0]];
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();

// w = semana (0 a 3; la última es de descarga). up() aplica el ajuste según cómo fueron las sesiones anteriores.
export const SESSIONS = [
  { n: 'Base', why: 'Ritmo cómodo y sostenido. Es lo que construye el fondo y te deja recuperar para los días duros. Debes poder hablar con frases completas.',
    t: (w, up) => times([6, 7, 8, 6][w], i => [[5, 4.8, up(i % 2 ? 5 : 3)]]) },
  { n: 'Cuestas de fuerza', why: 'Despacio y muy inclinado: glúteos, gemelos y muslos trabajan de verdad. Apoya todo el pie y empuja con el talón. Si necesitas agarrarte a la mesa, baja la cuesta.',
    t: (w, up) => times([4, 5, 5, 4][w], () => [[4, 4, up([10, 10, 12, 8][w])], [3, 3.5, 2]]) },
  { n: 'Paseo activo', why: 'Recuperación. Muy suave a propósito: sumas movimiento sin sumar cansancio, y puedes hacerlo mientras trabajas.',
    t: () => [[10, 4, 1], [10, 4, 2], [10, 4, 1]] },
  { n: 'Intervalos 3+3', why: 'Tres minutos fuertes y tres suaves, un método japonés probado en ensayos clínicos para mejorar la forma caminando. En los fuertes solo deberías poder decir frases cortas.',
    t: (w, up) => times([5, 5, 6, 5][w], () => [[3, 5.5, up([6, 7, 8, 5][w])], [3, 3.5, 2]]) },
  { n: 'Ruta larga', why: 'La sesión larga de la semana, con colinas que suben y bajan. Aquí es donde más energía gastas. Empieza conservador.',
    t: (w, up, seed) => { const x = rnd(seed), top = [6, 7, 8, 6][w], n = [10, 11, 12, 9][w], peak = n - 3 - (n - 3 + 1) % 2;
      return times(n, i => [[4, 4.5, up(i % 2 ? (i === peak ? top : 5 + Math.floor(x() * (top - 5))) : 2 + Math.floor(x() * 3))]]); } },
];
export const WEEKS = ['Semana 1: coger ritmo', 'Semana 2: subir un poco', 'Semana 3: la más dura', 'Semana 4: descarga'];
export function build(i, off, seed) {
  const w = Math.floor(i / 5) % 4, s = SESSIONS[i % 5], up = x => clamp(x + off, LIMIT.inc);
  return { n: s.n, why: s.why, t: [...WARM, ...s.t(w, up, seed + i), ...COOL] };
}

// Trabajar caminando: velocidad fija para poder teclear, cuesta que sube y baja, y sin avisos de voz.
// k: velocidad. m: minutos por tramo. p: parte de la cuesta máxima elegida.
export const DESK = [
  { n: 'Programar con IA', s: 'Programar', k: 2.4, m: 3, p: 1, why: 'Escribir prompts, leer respuestas y revisar cambios pequeños. Si puedes dictar los prompts, mejor: caminando se teclea algo más lento.' },
  { n: 'Revisar a fondo', s: 'Revisar', k: 2, m: 5, p: .7, why: 'Para diffs largos, depurar o decidir la arquitectura: menos cambios y cuestas más bajas, para no perder el hilo. Si te atascas, para la cinta y resuélvelo quieto.' },
  { n: 'Esperas y llamadas', s: 'Llamadas', k: 3.2, m: 3, p: .8, why: 'Para cuando el agente tiene trabajo para rato, o estás en una reunión. Si se te nota la respiración al hablar, baja la cuesta.' },
];
export const MINUTES = [20, 30, 45, 60];

// Cuesta máxima al trabajar, en %.
export const GRADES = [
  { n: 'Llano', top: 0, why: '' },
  { n: 'Suave', top: 6, why: '' },
  { n: 'Media', top: 10, why: '' },
  { n: 'Fuerte', top: 14, why: ' Para días de prompts cortos o dictados. Empieza con 20 o 30 minutos hasta que los gemelos se acostumbren.' },
];

// Recorridos: qué parte de la cuesta máxima toca en el tramo i de n. Tras cada subida fuerte viene una bajada.
const cycle = (...a) => i => a[i % a.length];
export const SHAPES = [
  { n: 'olas', f: cycle(.15, .6, 1, .6) },
  { n: 'colinas', f: cycle(.3, .7, .4, 1, .2, .8, .5, .9) },
  { n: 'escalones', f: cycle(.2, .4, .7, 1) },
  { n: 'repechos', f: cycle(.2, 1, .2, .7) },
  { n: 'pirámide', f: (i, n) => 1 - .9 * Math.abs(2 * i / (n - 1) - 1) },
];
export const shapeOf = mix => { const d = new Date(); return (Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) + mix) % SHAPES.length; };   // cada día, uno distinto
export function buildDesk(d, min, h, shape) {
  const { k, m, p, n: name, why } = DESK[d], { top, why: more } = GRADES[h], body = min - 3, t = [[2, 1.8, top ? 2 : 0]], tip = ' Pantalla a la altura de los ojos y codos en ángulo recto.';
  if (!top) t.push([body, k, 0]);
  else {
    const n = Math.max(5, Math.round(body / m)), inc = Array.from({ length: n }, (_, i) => clamp(Math.round(top * p * (.2 + .8 * (i === n - 1 ? .2 : SHAPES[shape].f(i, n)))), [1, LIMIT.inc[1]]));
    // Ni en las bajadas se queda en llano: el suelo es una quinta parte de la cuesta máxima.
    const long = inc.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]).slice(0, body % n).map(x => x[1]);   // los minutos sueltos van a los tramos más llanos
    inc.forEach((x, i) => { const w = Math.floor(body / n) + long.includes(i), last = t[t.length - 1]; if (last[1] === k && last[2] === x) last[0] += w; else t.push([w, k, x]); });
  }
  t.push([1, 1.5, 0]);
  const peak = Math.max(...t.map(x => x[2]));
  return { n: name, desk: true, grade: top ? 14 : 0, about: top ? `, ${SHAPES[shape].n} hasta el ${peak}\u00a0%` : ', en llano', t,
    why: `${why}${more}${tip}${top ? ' Con la cuesta subes unos centímetros respecto a la mesa: ajústala para la cuesta media.' : ''} Al acabar, siéntate o quédate de pie un rato.` };
}

// Calorías totales por minuto (incluyen las que gastarías en reposo), con el peso en kg.
export const kcalMin = (kmh, inc, kg) => met(kmh, inc) * 3.5 * kg / 200;
export const kcalPlan = (t, kg) => t.reduce((a, x) => a + x[0] * kcalMin(x[1], x[2], kg), 0);

// ---------- Rutas reales y retos ----------
// k = tramos [km, pendiente media %]. En las rutas la pendiente es la medida; dentro de cada tramo va y viene un punto, sin cambiar la media.
const CAMINO = 'Alturas y distancias de las guías del Camino Francés; el reparto dentro de cada tramo es aproximado.';
const ALPE = 'Pendiente media de cada kilómetro según swi-cycling.com.';
export const ROUTES = [
  ['Camino de Santiago: subida a O Cebreiro', [
    { id: 'c1', n: 'O Cebreiro 1: Las Herrerías a La Faba', k: [[.6, 2], [.6, 3], [.6, 5], [.5, 10], [.5, 11], [.5, 11]], why: `Asfalto tranquilo junto al río y, de golpe, kilómetro y medio al 10 % por el bosque. ${CAMINO}` },
    { id: 'c2', n: 'O Cebreiro 2: La Faba a Laguna de Castilla', k: [[.6, 10], [.6, 12], [.6, 11], [.6, 10]], why: `El tramo más duro de la subida, ya sin árboles. ${CAMINO}` },
    { id: 'c3', n: 'O Cebreiro 3: Laguna de Castilla a O Cebreiro', k: [[.6, 7], [.6, 6], [.6, 5], [.6, 5]], why: `La entrada en Galicia: la cuesta afloja hasta la aldea, a 1.300 metros. ${CAMINO}` },
  ]],
  ['Alpe d’Huez, en 5 etapas', [
    { id: 'a1', n: 'Alpe d’Huez 1: kilómetros 1 a 3', k: [[1, 9], [1, 10], [1, 9]], why: `Lo más duro está al principio, recién salido del valle. ${ALPE}` },
    { id: 'a2', n: 'Alpe d’Huez 2: kilómetros 4 a 6', k: [[1, 8], [1, 9], [1, 8]], why: `Curva tras curva a ritmo constante. ${ALPE}` },
    { id: 'a3', n: 'Alpe d’Huez 3: kilómetros 7 a 9', k: [[1, 9], [1, 9], [1, 7]], why: `Mitad de subida, con un respiro en el último kilómetro. ${ALPE}` },
    { id: 'a4', n: 'Alpe d’Huez 4: kilómetros 10 a 12', k: [[1, 8], [1, 9], [1, 9]], why: `El último bloque serio antes de ver la estación. ${ALPE}` },
    { id: 'a5', n: 'Alpe d’Huez 5: kilómetros 13 y 14', k: [[1, 6], [1, 2]], why: `La llegada, a 1.841 metros. Etapa corta para disfrutarla. ${ALPE}` },
  ]],
  ['Lagos de Covadonga', [
    { id: 'l1', n: 'Lagos 1: del desvío al bosque', k: [[1, 9], [1, 10]], why: 'El arranque desde Covadonga, según los carteles de pendiente de la carretera.' },
    { id: 'l2', n: 'Lagos 2: La Huesera', k: [[1, 11], [1, 11], [1.3, 13]], why: 'Dos kilómetros al 11 % y después La Huesera: 1,3 km al 13 %, casi el máximo de tu cinta. Según los carteles de pendiente de la carretera.' },
  ]],
  ['Retos', [
    { id: 'r1', n: 'Reto: 300 metros verticales', t: () => [[37.5, 4, 12]], why: 'Subir 300 metros de una vez, casi una Torre Eiffel. Una sola cuesta y mucha cabeza: si a los 10 minutos no puedes decir una frase corta, baja la velocidad.' },
    { id: 'r2', n: 'Reto: pirámide al 14 %', t: up => [6, 8, 10, 12, 14, 12, 10, 8, 6].map(i => [3, 4.3, up(i)]), why: 'La cuesta sube cada 3 minutos hasta el máximo de la cinta y vuelve a bajar. Lo difícil no es la cima, es el 12 % de después.' },
    { id: 'r3', n: 'Reto: 4x4 en cuesta', t: up => times(4, () => [[4, 4.8, up(12)], [3, 3.5, 2]]), why: 'Cuatro bloques de 4 minutos muy fuertes con 3 suaves entre medias. Es de lo más intenso que hay aquí: hazla descansado y nunca dos días seguidos.' },
  ]],
];
// Ritmos de las rutas: nombre, MET que se buscan, tope en llano en km/h y cómo se nota al hablar. De dónde salen, en el README.
export const PACES = [
  ['Paseo', 4, 4, 'Puedes mantener una conversación normal.'],
  ['Firme', 5, 4.8, 'Dices frases completas, pero no podrías cantar.'],
  ['Fuerte', 6, 5.5, 'Solo te salen frases cortas.'],
];
export const EFFORT = [-2, 4];                             // ajuste personal, en pasos de medio MET

// Velocidad para mantener el mismo esfuerzo: en la montaña también frenas cuando se empina. En llano manda el tope: para gastar lo
// mismo habría que ir demasiado deprisa.
export const paceAt = ([, m, top], inc, extra = 0) => Math.round(clamp((m + extra / 2 - 1) * 3.5 / (.1 + 1.8 * inc / 100) * 60 / 1000, [2, top]) * 10) / 10;

// mine: rutas propias, con la misma forma que ROUTES. exact: los tramos ya son los de verdad y no hace falta variarlos.
export const routeOf = (id, mine = []) => [...mine, ...ROUTES].flatMap(g => g[1]).find(x => x.id === id) || ROUTES[0][1][0];
export function buildRoute(id, pace, off, mine, extra) {
  const o = routeOf(id, mine), real = !!o.k, up = x => clamp(x + off, LIMIT.inc);
  const at = (d, inc) => { const k = paceAt(PACES[pace], inc, extra); return [Math.max(.1, Math.round(d / k * 600) / 10), k, inc]; };
  const body = !real ? o.t(up) : o.exact ? o.k.map(x => at(...x)) : o.k.flatMap(([d, g], j) => {
    const w = d >= 1 ? [0, 1, -1, 0] : [1, -1], sign = j % 2 ? -1 : 1;
    return w.map(v => at(d / w.length, clamp(g + v * sign, LIMIT.inc)));
  });
  return { n: o.n, why: o.why, route: true, real, id, t: [...WARM, ...body, ...COOL] };
}

// Dureza: minutos por encima de 4 MET, contando más cuanto más intensos.
export const tough = t => t.reduce((a, x) => a + x[0] * Math.max(0, met(x[1], x[2]) - 4) ** 1.3, 0);
export const level = t => { const d = tough(t); return d < 25 ? 'Suave' : d < 65 ? 'Media' : d < 140 ? 'Exigente' : 'Muy exigente'; };

// Alturas para comparar la subida acumulada, en metros.
const PEAKS = [['la Giralda', 104], ['la Torre Eiffel', 330], ['el Burj Khalifa', 828], ['el Mulhacén', 3479], ['el Teide', 3715], ['el Everest', 8849]];
export function summit(m) {
  if (m < 1) return '';
  const next = PEAKS.find(x => x[1] > m), done = PEAKS.filter(x => x[1] <= m).pop(), n = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
  return `En total has subido ${n(m)} m.${done ? ` Ya has pasado ${done[0]}.` : ''}${next ? ` Te faltan ${n(next[1] - m)} m para ${next[0]} (${n(next[1])} m).` : ' Más que el Everest desde el nivel del mar.'}`;
}
export const total = t => t.reduce((a, x) => a + x[0], 0);
export const km = t => t.reduce((a, x) => a + x[0] / 60 * x[1], 0);
export const climb = t => t.reduce((a, x) => a + x[0] / 60 * x[1] * 10 * x[2], 0);
const load = t => t.reduce((a, x) => a + x[0] * met(x[1], x[2]), 0);
export const effort = x => { const m = met(x[1], x[2]); return m < 3.6 ? ['Suave', 'Puedes charlar sin problema.'] : m < 5.7 ? ['Medio', 'Respiras más fuerte, pero hablas con frases completas.'] : ['Fuerte', 'Solo te salen frases cortas.']; };

// Código pegado: {"n":"Nombre","t":[[minutos, km/h, % cuesta], ...]}
export function parse(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  let o; try { o = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('Ese código no se entiende. Cópialo entero, de la primera { a la última }.'); }
  if (!Array.isArray(o.t) || !o.t.length || o.t.length > 80) throw new Error('El código no trae tramos.');
  const t = o.t.map(x => { const [m, k, i] = (Array.isArray(x) ? x : []).map(Number); if (!(m > 0 && k > 0 && i >= 0)) throw new Error('Hay un tramo con números que no valen.'); return [clamp(m, [.5, 60]), clamp(k, LIMIT.kmh), Math.round(clamp(i, LIMIT.inc))]; });
  if (total(t) > 120) throw new Error('Dura más de 2 horas. Pide uno más corto.');
  return { n: String(o.n || 'Entreno a medida').slice(0, 60), why: String(o.why || 'Entreno a medida, dentro de los límites de tu cinta.').slice(0, 300), t };
}
export const goal = x => `${dec(x[1], 1)} km/h y ${x[2]} %`;
