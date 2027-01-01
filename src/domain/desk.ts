// Trabajar caminando: velocidad fija para poder teclear, cuesta que sube y baja, y sin avisos de voz.
import { clamp, LIMIT } from './limits.ts';
import type { Leg, Workout } from './workout.ts';

// k: velocidad. m: minutos por tramo. p: parte de la cuesta máxima elegida.
interface Desk { n: string; s: string; k: number; m: number; p: number; why: string }
export const DESK: readonly Desk[] = [
  { n: 'Programar con IA', s: 'Programar', k: 2.4, m: 3, p: 1, why: 'Escribir prompts, leer respuestas y revisar cambios pequeños. Si puedes dictar los prompts, mejor: caminando se teclea algo más lento.' },
  { n: 'Revisar a fondo', s: 'Revisar', k: 2, m: 5, p: .7, why: 'Para diffs largos, depurar o decidir la arquitectura: menos cambios y cuestas más bajas, para no perder el hilo. Si te atascas, para la cinta y resuélvelo quieto.' },
  { n: 'Esperas y llamadas', s: 'Llamadas', k: 3.2, m: 3, p: .8, why: 'Para cuando el agente tiene trabajo para rato, o estás en una reunión. Si se te nota la respiración al hablar, baja la cuesta.' },
];
export const MINUTES: readonly number[] = [20, 30, 45, 60, 90, 120];

// Cuesta máxima al trabajar, en %.
export const GRADES: readonly { n: string; top: number; why: string }[] = [
  { n: 'Llano', top: 0, why: '' },
  { n: 'Suave', top: 6, why: '' },
  { n: 'Media', top: 10, why: '' },
  { n: 'Fuerte', top: 14, why: ' Para días de prompts cortos o dictados. Empieza con 20 o 30 minutos hasta que los gemelos se acostumbren.' },
];

// Recorridos: qué parte de la cuesta máxima toca en el tramo i de n. Tras cada subida fuerte viene una bajada.
const cycle = (...a: number[]) => (i: number) => a[i % a.length] ?? 0;
export const SHAPES: readonly { n: string; f: (i: number, n: number) => number }[] = [
  { n: 'olas', f: cycle(.15, .6, 1, .6) },
  { n: 'colinas', f: cycle(.3, .7, .4, 1, .2, .8, .5, .9) },
  { n: 'escalones', f: cycle(.2, .4, .7, 1) },
  { n: 'repechos', f: cycle(.2, 1, .2, .7) },
  { n: 'pirámide', f: (i, n) => 1 - .9 * Math.abs(2 * i / (n - 1) - 1) },
];
export const shapeOf = (mix: number, d = new Date()) => (Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) + mix) % SHAPES.length;   // cada día, uno distinto

const pick = <T>(list: readonly T[], i: number): T => { const x = list[i] ?? list[0]; if (x === undefined) throw new RangeError('lista vacía'); return x; };
export function buildDesk(d: number, min: number, h: number, shape: number): Workout {
  const { k, m, p, n: name, why } = pick(DESK, d), { top, why: more } = pick(GRADES, h), form = pick(SHAPES, shape), body = min - 3;
  const t: [number, number, number][] = [[2, 1.8, top ? 2 : 0]], tip = ' Pantalla a la altura de los ojos y codos en ángulo recto.';
  if (!top) t.push([body, k, 0]);
  else {
    // Ni en las bajadas se queda en llano: el suelo es una quinta parte de la cuesta máxima.
    const n = Math.max(5, Math.round(body / m)), inc = Array.from({ length: n }, (_, i) => clamp(Math.round(top * p * (.2 + .8 * (i === n - 1 ? .2 : form.f(i, n)))), [1, LIMIT.inc[1]]));
    const long = inc.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]).slice(0, body % n).map(x => x[1]);   // los minutos sueltos van a los tramos más llanos
    inc.forEach((x, i) => { const w = Math.floor(body / n) + Number(long.includes(i)), last = t[t.length - 1]; if (last?.[1] === k && last[2] === x) last[0] += w; else t.push([w, k, x]); });
  }
  t.push([1, 1.5, 0]);
  const peak = Math.max(...t.map(x => x[2]));
  return { n: name, desk: true, grade: top ? 14 : 0, about: top ? `, ${form.n} hasta el ${peak}\u00a0%` : ', en llano', t: t satisfies Leg[],
    why: `${why}${more}${tip}${top ? ' Con la cuesta subes unos centímetros respecto a la mesa: ajústala para la cuesta media.' : ''} Al acabar, siéntate o quédate de pie un rato.` };
}
