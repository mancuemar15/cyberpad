// Objetivo de pasos de cada día. Por qué 10.000 y de dónde salen los minutos: docs/entrenos.md.
import { dec, num } from './format.ts';
import { GOAL } from './limits.ts';
import type { Session } from './saved.ts';
import { legsOf } from './week.ts';
import type { Leg } from './workout.ts';

export { GOAL };
// Pasos por minuto a cada velocidad en km/h, medidos en cinta: CADENCE-adults, 2019.
const CADENCE: readonly (readonly [kmh: number, steps: number])[] = [[.8, 45.4], [1.61, 67.8], [2.41, 83.8], [3.22, 96.1], [4.02, 105.8], [4.83, 113.6], [5.63, 121.5], [6.44, 129]];
const SANE = [.6, 1.5] as const, RECENT = 5;              // cuánto puede apartarse alguien de esa media sin que parezca un contador roto

export function stepsPerMinute(kmh: number) {
  const j = CADENCE.findIndex(x => x[0] >= kmh), hi = CADENCE.at(j), lo = CADENCE[j - 1];
  return !hi ? 0 : !lo || j < 0 ? hi[1] : lo[1] + (hi[1] - lo[1]) * (kmh - lo[0]) / (hi[0] - lo[0]);
}
// Cuántos pasos das por cada uno de la media, a la misma velocidad. Sale de las últimas sesiones que contó la cinta.
export function stride(log: readonly Session[]) {
  const mine = log.flatMap(x => {
    const mean = legsOf(x).reduce((a, [min, kmh]) => a + min * stepsPerMinute(kmh), 0), steps = x.steps ?? 0;
    return x.m && x.s >= 600 && mean && steps / mean >= SANE[0] && steps / mean <= SANE[1] ? [{ steps, mean }] : [];
  }).slice(-RECENT);
  return mine.length ? mine.reduce((a, x) => a + x.steps, 0) / mine.reduce((a, x) => a + x.mean, 0) : 1;
}
// Pasos que se esperan de un entreno entero.
export const stepsIn = (legs: readonly Leg[], log: readonly Session[]) => legs.reduce((a, [min, kmh]) => a + min * stepsPerMinute(kmh), 0) * stride(log);
export function goalOf(steps: number, log: readonly Session[], kmh: number) {
  const left = Math.max(0, GOAL - Math.round(steps));
  return { done: !left, left, minutes: Math.ceil(left / (stepsPerMinute(kmh) * stride(log)) / 5) * 5 };
}
export function sayGoal(steps: number, log: readonly Session[], kmh: number) {
  const { done, left, minutes } = goalOf(steps, log, kmh);
  return done ? 'Objetivo de pasos cumplido.' : `Te ${left === 1 ? 'falta 1 paso' : `faltan ${num(left)} pasos`}, unos ${minutes} min a ${dec(kmh, 1)} km/h.`;
}
