// Qué pasa con el plan al terminar una sesión.
import { clamp } from './limits.ts';
import { LONG, SESSIONS, SIZE } from './plan.ts';
import type { Workout } from './workout.ts';
import { total } from './workout.ts';

export type Feel = -1 | 0 | 1;                             // muy duro, en su punto, fácil
export interface Plan { i: number; off: number; seed: number }   // sesión que toca, dureza y recorrido
export interface Done { work: Workout; sec: number; custom: boolean; i: number }
export const HARDNESS = [-3, 2] as const;

export const half = (run: Done) => run.sec >= total(run.work.t) * 30;   // con menos de la mitad, el plan no avanza
const swaps = (me: Plan, run: Done) => !!run.work.route && half(run) && [1, 3, LONG].includes(me.i % 5);   // una ruta o un reto vale por la sesión dura o larga que tocaba
const walks = (me: Plan, run: Done) => !!run.work.desk && run.sec >= 30 * 60 && me.i % 5 === 2;   // 30 min trabajando valen por la sesión suave

export function advance(me: Plan, run: Done, feel: Feel): Plan {
  const off = half(run) && !run.work.real ? clamp(me.off + feel, HARDNESS) : me.off;
  const own = half(run) && !run.custom && !run.work.desk && !run.work.route && run.i === me.i;
  if (walks(me, run)) return { ...me, off, i: me.i + 1 };
  if (!swaps(me, run) && !own) return { ...me, off };
  return me.i + 1 < SIZE ? { ...me, off, i: me.i + 1 } : { i: 0, seed: me.seed + 1, off: clamp(off + 1, HARDNESS) };
}

// Lo que se cuenta al terminar sobre el plan.
export function resultOf(me: Plan, run: Done) {
  if (walks(me, run)) return 'Cuenta como tu Paseo activo del plan.';
  if (swaps(me, run)) return `Cuenta como tu sesión de ${SESSIONS[me.i % 5 as 0].n} del plan.`;
  return !run.work.desk && !half(run) ? 'Es menos de la mitad, así que esta sesión sigue pendiente.' : '';
}
