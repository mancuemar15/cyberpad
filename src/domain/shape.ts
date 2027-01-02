// Las tres formas de una misma sesión: cuestan lo mismo y duran lo mismo, pero no se parecen. Todas acaban aflojando, porque lo último es lo que
// más se recuerda. Por qué: docs/adr/0020.
import { FAST, met, slopeFor, speedFor, zoneOf } from './effort.ts';
import { clamp, LIMIT } from './limits.ts';
import { build, ceiling } from './plan.ts';
import type { Plan } from './progress.ts';
import type { Leg, Workout } from './workout.ts';
import { byZone, tough } from './workout.ts';

export type Shape = 'down' | 'pyramid' | 'mix';
export const SHAPES: readonly { id: Shape; n: string; why: string }[] = [
  { id: 'down', n: 'Bajando', why: 'Lo más duro, al principio. Luego afloja.' },
  { id: 'pyramid', n: 'Pirámide', why: 'Sube hasta la mitad y vuelve a bajar.' },
  { id: 'mix', n: 'Alterna', why: 'Un tramo rápido y otro empinado, por turnos.' },
];

// Cuánto se aparta cada esfuerzo de la media, de 1 a -1. at: por dónde va la sesión, de 0 a 1.
const CURVE: Record<Shape, (at: number) => number> = { down: at => 1 - 2 * at, pyramid: at => 1 - 2 * Math.abs(2 * at - 1), mix: at => .5 - at };
const HARD = [5.9, 99] as const, MID = [3.7, 5.45] as const;   // entre qué MET se mueve: un día duro no deja de serlo, ni uno suave se vuelve duro

const pair = (x: Leg | undefined) => [x?.[1] ?? 0, x?.[2] ?? 0] as const;
// max: la cuesta más alta permitida.
export function reshape(t: readonly Leg[], shape: Shape, max: number = LIMIT.inc[1]): readonly Leg[] {
  const spots = t.flatMap((x, i) => zoneOf(x[1], x[2]) === 'easy' ? [] : [i]), time = spots.reduce((a, i) => a + (t[i]?.[0] ?? 0), 0); if (spots.length < 2) return t;
  const mean = spots.reduce((a, i) => { const [m, k, c] = t[i] as Leg; return a + m * met(k, c); }, 0) / time, [low, high] = mean >= 5.7 ? HARD : MID, wide = clamp(Math.min(mean - low, high - mean), [.25, .7]);
  const leg = ([min, kmh, was]: Leg, j: number, by: number, width: number): Leg => {
    const at = j / (spots.length - 1), own = shape === 'mix' ? (met(kmh, was) - mean) * .8 * (1 - at) : 0;   // en la que alterna se notan las colinas al azar de la ruta larga
    const want = mean + by + width * CURVE[shape](at) + own, k = shape !== 'mix' ? kmh : Math.min(FAST, Math.round(kmh * (j % 2 ? 8.5 : 11.2)) / 10), inc = Math.round(clamp(slopeFor(want, k), [LIMIT.inc[0], max]));
    return [min, inc === max && met(k, inc) < want - .1 ? Math.min(FAST, Math.round(speedFor(want, inc) * 10) / 10) : k, inc];   // en el tope de cuesta, un poco más deprisa
  };
  // La cuesta va de punto en punto: se prueba un poco más y un poco menos hasta que cuesta lo mismo que lo previsto.
  // En un día duro, los minutos fuertes tienen que ser los mismos; en los demás, que no aparezcan más de la cuenta.
  const goal = tough(t), hard = byZone(t).hard, zones = (now: readonly Leg[]) => { const by = byZone(now).hard - hard; return mean >= 5.7 ? by ? 1 : 0 : Math.max(0, by) / time * .2; }; let best = t, miss = Infinity;
  for (const scale of [1, .75, .5]) for (let n = -12; n <= 12; n++) {
    const now = t.map((x, i) => { const j = spots.indexOf(i); return j < 0 ? x : leg(x, j, n * .05, wide * scale); }), ends = met(...pair(now[spots.at(-1) ?? 0])), flat = Math.max(...spots.map(i => met(...pair(now[i])))) <= ends;
    const off = Math.abs(tough(now) / Math.max(1, goal) - 1) + zones(now) + (flat ? .2 : 0) + (1 - scale) * .05 + Math.abs(n) * .0005;
    if (off < miss) { miss = off; best = now; }
  }
  return best;
}
// La sesión i del plan, con su forma.
export function shaped(i: number, { off, seed, steep }: Omit<Plan, 'i'>, shape: Shape, more = 0): Workout { const w = build(i, off, seed, steep, more); return { ...w, t: reshape(w.t, shape, ceiling(i)) }; }
