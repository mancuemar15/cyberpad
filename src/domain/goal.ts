// Objetivo de pasos de cada día. Por qué 10.000 y de dónde salen los minutos: docs/entrenos.md.
import { num } from './format.ts';
import type { Session } from './saved.ts';

export const GOAL = 10000;
const CADENCE = 84, SANE = [40, 140] as const, RECENT = 5;   // pasos por minuto a 2,4 km/h, y lo que es creíble caminando

// Tus pasos por minuto al trabajar, si la cinta los ha medido en las últimas sesiones.
function cadence(log: readonly Session[]) {
  const mine = log.filter(x => { const pace = (x.steps ?? 0) / x.s * 60; return x.desk && x.m && x.s >= 600 && pace >= SANE[0] && pace <= SANE[1]; }).slice(-RECENT), s = mine.reduce((a, x) => a + x.s, 0);
  return s ? mine.reduce((a, x) => a + (x.steps ?? 0), 0) / s * 60 : CADENCE;
}
export function goalOf(steps: number, log: readonly Session[]) {
  const left = Math.max(0, GOAL - Math.round(steps));
  return { done: !left, left, minutes: Math.ceil(left / cadence(log) / 5) * 5 };
}
export function sayGoal(steps: number, log: readonly Session[]) {
  const { done, left, minutes } = goalOf(steps, log);
  return done ? 'Objetivo de pasos cumplido.' : `Te ${left === 1 ? 'falta 1 paso' : `faltan ${num(left)} pasos`}, unos ${minutes} min trabajando.`;
}
