// Registro por días. La cinta pone sus contadores a cero al pararse o apagarse, así que de cada mensaje se suma solo lo nuevo.
import { kcalMin } from './effort.ts';
import type { Live } from './ftms.ts';

export interface Day { s: number; km: number; steps: number; up: number; k: number }   // segundos, km, pasos, metros de subida, kcal
export type Days = Readonly<Record<string, Day>>;
export const EMPTY: Day = { s: 0, km: 0, steps: 0, up: 0, k: 0 };
export const FIELDS = Object.keys(EMPTY) as (keyof Day)[];

export function add(days: Days, key: string, x: Partial<Day>, sign: 1 | -1 = 1): Days {
  const o = { ...EMPTY, ...days[key] };
  for (const f of FIELDS) o[f] = Math.max(0, o[f] + sign * (x[f] ?? 0));
  return { ...days, [key]: o };
}

export interface AllDays { days: Days; far: Readonly<Record<string, Days>> }   // los de este aparato y los de los demás
// Un día suma lo de todos los aparatos. Dos registros idénticos son la misma caminata, copiada de uno a otro.
export function dayOf(all: AllDays, key: string): Day {
  const o = { ...EMPTY }, seen = new Set<string>();
  for (const days of [all.days, ...Object.values(all.far)]) {
    const x = days[key], id = x && `${x.s}|${x.km}|${x.up}`;
    if (x && id && !seen.has(id)) { seen.add(id); for (const f of FIELDS) o[f] += x[f]; }
  }
  return o;
}
export const dayKeys = (all: AllDays) => [...new Set([all.days, ...Object.values(all.far)].flatMap(x => Object.keys(x)))].sort().reverse();

// Lo último que marcaban los contadores de la cinta. Se guarda: así, al recargar o tras un corte, también cuenta lo caminado entre medias.
export interface Mark { s: number; m: number; n: number; c: number; at: number }
export function count(before: Mark | null, live: Live, at: number, kg: number, vest = 0): { mark: Mark; day: Day } {
  const mark: Mark = { s: live.s ?? 0, m: live.m ?? 0, n: live.steps ?? 0, c: live.kcal ?? 0, at }, kmh = live.kmh ?? 0, inc = live.inc ?? 0;
  const same = !!before && at - before.at < 12 * 36e5 && mark.s >= before.s && mark.m >= before.m && mark.n >= before.n;   // siguen donde estaban
  const from = same ? before : kmh > 0 ? { s: 0, m: 0, n: 0, c: 0 } : mark;   // si empezaron de cero, todo es nuevo; si está quieta, solo se toma nota
  const s = mark.s - from.s, m = mark.m - from.m;
  return { mark, day: { s, km: m / 1000, steps: mark.n - from.n, up: m * Math.sin(Math.atan(inc / 100)), k: kg ? kcalMin(kmh, inc, kg, vest) * s / 60 : Math.max(0, mark.c - from.c) } };
}
