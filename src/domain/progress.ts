// Qué cambia la respuesta al terminar una sesión. Por dónde va el plan lo lleva coach.ts.
import { clamp } from './limits.ts';
import type { Steep } from './plan.ts';
import { HARD_DAYS } from './plan.ts';
import type { Workout } from './workout.ts';
import { total } from './workout.ts';

export type Feel = -1 | 0 | 1;                             // muy duro, en su punto, fácil
export interface Plan { i: number; off: number; seed: number; steep: Steep }   // sesión que toca, dureza, recorrido y dureza de los días duros
export interface Done { work: Workout; sec: number; custom: boolean; i: number }
export const HARDNESS = [-3, 2] as const, STEEPNESS = [-3, 6] as const;   // con 6, los intervalos llegan al 14 %

export const half = ({ work, sec }: Done) => sec >= (total(work.t) - (work.more ?? 0)) * 30;   // con menos de la mitad de lo previsto, no cuenta
const isHard = ({ work, custom, i }: Done) => !!work.route || !custom && !work.desk && HARD_DAYS.includes(i % 5);

// La respuesta ajusta solo las sesiones de su clase: que la base sea fácil no endurece los intervalos, ni al revés.
export function answer(me: Plan, run: Done, feel: Feel): Plan {
  if (!half(run) || run.work.real) return me;
  return isHard(run) ? { ...me, steep: clamp((me.steep ?? me.off) + feel, STEEPNESS) } : { ...me, off: clamp(me.off + feel, HARDNESS) };
}
// Qué cambia la respuesta. Una ruta real o media sesión no cambian nada.
export function sayAnswer(run: Done) {
  return !half(run) || run.work.real ? 'Se guarda con la sesión.' : `«Fácil» sube un punto la cuesta de tus días ${isHard(run) ? 'duros' : 'suaves'}. «Muy duro» la baja.`;
}
