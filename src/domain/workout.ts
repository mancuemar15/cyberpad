// Un entreno es una lista de tramos. Aquí se mide, se recorre y se lee uno pegado.
import type { Zone } from './effort.ts';
import { kcalMin, met, zoneOf } from './effort.ts';
import { dec } from './format.ts';
import { clamp, LIMIT } from './limits.ts';

export type Leg = readonly [minutes: number, kmh: number, inc: number];
export interface Workout {
  n: string; why: string; t: readonly Leg[];
  desk?: boolean; grade?: number; about?: string;            // trabajando
  route?: boolean; real?: boolean; id?: string;              // ruta o reto; real: con pendientes medidas
}

const sum = (t: readonly Leg[], f: (x: Leg) => number) => t.reduce((a, x) => a + f(x), 0);
export const total = (t: readonly Leg[]) => sum(t, x => x[0]);
export const km = (t: readonly Leg[]) => sum(t, x => x[0] / 60 * x[1]);
export const climb = (t: readonly Leg[]) => sum(t, x => x[0] / 60 * x[1] * 10 * x[2]);
export const kcalPlan = (t: readonly Leg[], kg: number) => sum(t, x => x[0] * kcalMin(x[1], x[2], kg));
export const goal = (x: Leg) => `${dec(x[1], 1)} km/h y ${x[2]} %`;
export const byZone = (t: readonly Leg[]) => { const o: Record<Zone, number> = { easy: 0, mid: 0, hard: 0 }; for (const x of t) o[zoneOf(x[1], x[2])] += x[0]; return o; };

// Dureza: minutos por encima de 4 MET, contando más cuanto más intensos.
export const tough = (t: readonly Leg[]) => sum(t, x => x[0] * Math.max(0, met(x[1], x[2]) - 4) ** 1.3);
export const level = (t: readonly Leg[]) => { const d = tough(t); return d < 25 ? 'Suave' : d < 65 ? 'Media' : d < 140 ? 'Exigente' : 'Muy exigente'; };
export const HARD = 65;                                    // a partir de aquí conviene descansar al día siguiente

export function legAt(t: readonly Leg[], minute: number): Leg {
  for (const x of t) { if (minute < x[0]) return x; minute -= x[0]; }
  return t[t.length - 1] ?? [0, LIMIT.kmh[0], 0];
}
export function upTo(t: readonly Leg[], minute: number): Leg[] {
  const o: Leg[] = [];
  for (const x of t) { if (minute <= 0) break; o.push([Math.min(x[0], minute), x[1], x[2]]); minute -= x[0]; }
  return o;
}

// Código pegado: {"n":"Nombre","t":[[minutos, km/h, % cuesta], ...]}
export function parse(text: string): Workout {
  let o: { n?: unknown; why?: unknown; t?: unknown };
  try { o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as typeof o; } catch { throw new Error('Ese código no se entiende. Cópialo entero, de la primera { a la última }.'); }
  if (!Array.isArray(o.t) || !o.t.length || o.t.length > 80) throw new Error('El código no trae tramos.');
  const t = o.t.map((x: unknown): Leg => {
    const [m = NaN, k = NaN, i = NaN] = (Array.isArray(x) ? x : []).map(Number);
    if (!(m > 0 && k > 0 && i >= 0)) throw new Error('Hay un tramo con números que no valen.');
    return [clamp(m, [.5, 60]), clamp(k, LIMIT.kmh), Math.round(clamp(i, LIMIT.inc))];
  });
  if (total(t) > 120) throw new Error('Dura más de 2 horas. Pide uno más corto.');
  const word = (x: unknown, or: string, max: number) => (typeof x === 'string' && x || or).slice(0, max);
  return { n: word(o.n, 'Entreno a medida', 60), why: word(o.why, 'Entreno a medida, dentro de los límites de tu cinta.', 300), t };
}
