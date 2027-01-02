// Forma de lo que se guarda. Es un contrato con los datos que ya existen, aquí y en la base de datos: docs/datos.md.
// Lo que llega de fuera (lo guardado, una copia pegada o la base de datos) pasa siempre por clean().
import type { Days, Mark } from './days.ts';
import { add, EMPTY } from './days.ts';
import { MARKS } from './coach.ts';
import { DESK, GRADES, MINUTES, SHAPES } from './desk.ts';
import { dayKey, isDay } from './format.ts';
import type { Route } from './gpx.ts';
import { isRoute } from './gpx.ts';
import type { Steep } from './plan.ts';
import { SIZE } from './plan.ts';
import type { Feel } from './progress.ts';
import { HARDNESS, STEEPNESS } from './progress.ts';
import { EFFORT, PACES } from './routes.ts';
import { isTrips } from './trip.ts';
import type { Pace } from './week.ts';

// Una sesión hecha. Las antiguas traen menos campos.
export interface Session {
  d: number; s: number;                                    // hora de guardarla y segundos
  a?: number; n?: string; km?: number; up?: number; steps?: number; k?: number;   // hora de empezar, nombre, km, subida, pasos, kcal
  r?: Feel; id?: string; desk?: boolean;                    // cómo fue, ruta y si era trabajando
  ok?: boolean; hard?: boolean; m?: boolean; by?: string;    // si llegó a la mitad, si fue dura, si los datos son de la cinta y en qué aparato se hizo
  p?: readonly Pace[];                                     // cada cambio de ritmo
  v?: number;                                              // kilos del chaleco, si se llevó
}
export const sessionKey = (x: Session) => `${x.d}/${x.by ?? ''}`;   // dos aparatos pueden guardar en el mismo instante
export interface OwnRoute { at: number; v: Route | null }  // v vacío: ruta quitada
// Ajustes, con la hora de su último cambio en at.
export interface Settings {
  i: number; off: number; seed: number; kg: number;         // plan: sesión que toca, dureza y recorrido. Peso
  steep: Steep;                                            // dureza de los días duros
  marks: string;                                           // lo que la cinta no puede saber: coach.ts
  trip: string;                                            // los viajes empezados: trip.ts
  snd: boolean; bip: boolean; auto: boolean; autod: boolean;   // voz, pitido y cambios automáticos al entrenar y al trabajar
  d: number; min: number; h: number; mix: number;          // trabajar: tarea, minutos, cuesta máxima y forma
  r: string; pace: number; eff: number;                    // ruta, ritmo y ajuste de esfuerzo
}
export type Setting = keyof Settings;
export const PREFS = { snd: true, d: 0, min: 30, h: 2, mix: 0, autod: true, bip: false, r: 'c1', pace: 1, eff: 0, auto: false } satisfies Partial<Settings>;
export const START: Settings = { i: 0, off: 0, seed: 7, kg: 0, steep: null, marks: '', trip: '', ...PREFS };
export const SETTINGS = Object.keys(START) as Setting[];
export const isPref = (f: Setting) => f in PREFS;

interface Shared { at: Record<Setting, number>; names: Record<string, string>; log: readonly Session[]; routes: Readonly<Record<string, OwnRoute>>; belt: Mark | null }
export interface Me extends Settings, Shared {
  dev: string; days: Days; far: Readonly<Record<string, Days>>;   // este aparato, sus días y los de los demás
  on: boolean; seen: boolean; name: string;                // cinta: si hay que reconectar, si ya se conectó alguna vez y cómo se llama
  rev: number; origin: string;                             // hasta dónde se ha bajado de la base de datos, y de cuál
}
export type Clean = Partial<Settings> & Shared & { by: Record<string, Days> };

const int = (a: number, b: number) => (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= a && x <= b, yes = (x: unknown) => typeof x === 'boolean';
export const isText = (x: unknown): x is string => typeof x === 'string', isId = (x: unknown): x is string => isText(x) && /^[a-z0-9]{6,16}$/.test(x);
export const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isAmount = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
export const isTime = (x: unknown): x is number => isAmount(x) && Number.isInteger(x) && x < 1e13;
export const isKg = (x: unknown): x is number => isAmount(x) && x >= 35 && x <= 250;
export const isPaces = (x: unknown): x is Pace[] => Array.isArray(x) && x.length <= 1000 && x.every(q => Array.isArray(q) && q.length === 3 && q.every(isAmount));

const VALID: Record<Setting, (x: unknown) => boolean> = {
  i: int(0, SIZE - 1), off: int(...HARDNESS), steep: int(...STEEPNESS), seed: int(0, 1e9), kg: x => x === 0 || isKg(x),
  snd: yes, bip: yes, auto: yes, autod: yes, d: int(0, DESK.length - 1), min: x => MINUTES.includes(x as number), h: int(0, GRADES.length - 1), mix: int(0, SHAPES.length - 1),
  marks: x => isText(x) && x.length <= 4000 && MARKS.test(x), trip: isTrips, r: isText, pace: int(0, PACES.length - 1), eff: int(...EFFORT),
};
const SESSION: Record<keyof Session, (x: unknown) => boolean> = { d: isTime, a: isTime, n: isText, s: isAmount, km: isAmount, up: isAmount, steps: isAmount, k: isAmount, r: int(-1, 1), id: isText, desk: yes, ok: yes, hard: yes, m: yes, by: isId, p: isPaces, v: int(6, 10) };

const entries = (x: unknown) => isObj(x) ? Object.entries(x) : [];
const cleanDays = (x: unknown): Days => Object.fromEntries(entries(x).filter(([k, y]) => isDay(k) && isObj(y))
  .map(([k, y]) => [k, Object.fromEntries(Object.keys(EMPTY).map(f => { const v = (y as Record<string, unknown>)[f]; return [f, isAmount(v) ? v : 0]; })) as unknown as typeof EMPTY]));
const cleanSession = (x: unknown): Session | null => isObj(x) && isTime(x.d) && isAmount(x.s) ? Object.fromEntries(Object.entries(x).filter(([f, v]) => Object.hasOwn(SESSION, f) && SESSION[f as keyof Session](v))) as unknown as Session : null;

// own: aparato al que se apuntan los días si no dicen de cuál son.
export function clean(input: unknown, own: string): Clean {
  const o = isObj(input) ? input : {}, set: Partial<Record<Setting, unknown>> = {}, by: Record<string, Days> = {}, names: Record<string, string> = {}, routes: Record<string, OwnRoute> = {};
  for (const f of SETTINGS) if (VALID[f](o[f])) set[f] = o[f];
  const log = (Array.isArray(o.log) ? o.log : []).map(cleanSession).filter(x => x !== null).sort((a, b) => a.d - b.d);
  for (const [k, x] of entries(isObj(o.by) ? o.by : { ...isObj(o.far) ? o.far : {}, [isId(o.dev) ? o.dev : own]: o.days })) if (isId(k)) by[k] = cleanDays(x);
  for (const [k, x] of entries(o.names)) if (isId(k) && isText(x)) names[k] = x.slice(0, 40);
  for (const [k, x] of entries(o.routes)) if (isId(k) && isObj(x) && isTime(x.at) && (x.v === null || isRoute(x.v))) routes[k] = { at: x.at, v: x.v };
  const b = isObj(o.belt) ? o.belt : {}, { s, m, n, c, at: seen } = b as unknown as Mark, belt = [s, m, n, c, seen].every(Number.isFinite) ? { s, m, n, c, at: seen } : null;
  const last = log.filter(x => x.ok && !x.desk).pop()?.d ?? 0;   // datos anteriores a me.at: manda quien entrenó el último
  const times = isObj(o.at) ? o.at : {}, at = {} as Record<Setting, number>;
  for (const f of SETTINGS) {
    const chosen = f in set && set[f] !== START[f], t = times[f];   // elegido a propósito, no el valor de fábrica
    at[f] = isTime(t) ? t : f === 'kg' || f === 'steep' || f === 'marks' || f === 'trip' ? (chosen ? last || 1 : 0) : isPref(f) ? Number(chosen) : last || Number(chosen);
  }
  return { ...set as Partial<Settings>, at, by, names, log, routes, belt };
}

// Lo leído del aparato. fresh: identificador que usará si aún no tenía uno.
export function restore(input: unknown, fresh: string): Me {
  const o = isObj(input) ? input : {}, dev = isId(o.dev) ? o.dev : fresh, { by, ...c } = clean(o, dev), { [dev]: own = {}, ...far } = by;
  const days = o.days ? own : c.log.reduce((d, x) => add(d, dayKey(new Date(x.d)), { s: x.s, km: x.km ?? 0, up: x.up ?? 0, k: x.k ?? 0, steps: x.steps ?? 0 }), own);   // historial anterior al registro por días
  return { ...START, ...c, dev, days, far, on: !!o.on, seen: !!o.seen, name: isText(o.name) ? o.name : '', rev: isTime(o.rev) ? o.rev : 0, origin: isText(o.origin) ? o.origin : '' };
}

export const allDays = (me: Me): Record<string, Days> => ({ ...me.far, [me.dev]: me.days });
export const settingsOf = (me: Settings) => Object.fromEntries(SETTINGS.map(f => [f, me[f]])) as unknown as Settings;
// Copia completa, para el botón de Ajustes.
export const pack = (me: Me) => JSON.stringify({ cyberpad: 1, at: me.at, ...settingsOf(me), belt: me.belt, names: me.names, by: allDays(me), log: me.log, routes: me.routes });
