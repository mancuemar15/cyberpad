// Qué pasa con el plan al terminar una sesión.
import { clamp } from './limits.ts';
import type { Steep } from './plan.ts';
import { HARD_DAYS, LONG, SESSIONS, SIZE } from './plan.ts';
import type { Workout } from './workout.ts';
import { total } from './workout.ts';

export type Feel = -1 | 0 | 1;                             // muy duro, en su punto, fácil
export interface Plan { i: number; off: number; seed: number; steep: Steep }   // sesión que toca, dureza, recorrido y dureza de los días duros
export interface Done { work: Workout; sec: number; custom: boolean; i: number }
export const HARDNESS = [-3, 2] as const, STEEPNESS = [-3, 6] as const;   // con 6, los intervalos llegan al 14 %

export const half = (run: Done) => run.sec >= total(run.work.t) * 30;   // con menos de la mitad, el plan no avanza
const swaps = (me: Plan, run: Done) => !!run.work.route && half(run) && [...HARD_DAYS, LONG].includes(me.i % 5);   // una ruta o un reto vale por la sesión dura o larga que tocaba
const walks = (me: Plan, run: Done) => !!run.work.desk && run.sec >= 30 * 60 && me.i % 5 === 2;   // 30 min trabajando valen por la sesión suave
const isHard = ({ work, custom, i }: Done) => !!work.route || !custom && !work.desk && HARD_DAYS.includes(i % 5);

// La siguiente sesión. Al acabar las cuatro semanas, otra vuelta: un punto más dura y con otro recorrido.
const step = (me: Plan): Plan => me.i + 1 < SIZE ? { ...me, i: me.i + 1 } : { i: 0, seed: me.seed + 1, off: clamp(me.off + 1, HARDNESS), steep: me.steep === null ? null : clamp(me.steep + 1, STEEPNESS) };

// La respuesta ajusta solo las sesiones de su clase: que la base sea fácil no endurece los intervalos, ni al revés.
function answer(me: Plan, run: Done, feel: Feel): Plan {
  if (!half(run) || run.work.real) return me;
  return isHard(run) ? { ...me, steep: clamp((me.steep ?? me.off) + feel, STEEPNESS) } : { ...me, off: clamp(me.off + feel, HARDNESS) };
}
// Qué cambia la respuesta. Una ruta real o media sesión no cambian nada.
export function sayAnswer(run: Done) {
  return !half(run) || run.work.real ? 'Se guarda con la sesión.' : `«Fácil» sube un punto la cuesta de tus días ${isHard(run) ? 'duros' : 'suaves'}. «Muy duro» la baja.`;
}
export function advance(me: Plan, run: Done, feel: Feel): Plan {
  const now = answer({ i: me.i, off: me.off, seed: me.seed, steep: me.steep }, run, feel), own = half(run) && !run.custom && !run.work.desk && !run.work.route && run.i === me.i;
  return walks(me, run) || swaps(me, run) || own ? step(now) : now;
}
// La ruta larga se ha hecho en la calle o en el monte: el plan sigue, sin apuntar kilómetros que la cinta no ha medido.
export const outdoors = ({ i, off, seed, steep }: Plan): Plan => i % 5 === LONG ? step({ i, off, seed, steep }) : { i, off, seed, steep };

// Lo que se cuenta al terminar sobre el plan.
export function resultOf(me: Plan, run: Done) {
  if (walks(me, run)) return 'Cuenta como tu Paseo activo del plan.';
  if (swaps(me, run)) return `Cuenta como tu sesión de ${SESSIONS[me.i % 5 as 0].n} del plan.`;
  return !run.work.desk && !half(run) ? 'Es menos de la mitad, así que esta sesión sigue pendiente.' : '';
}
