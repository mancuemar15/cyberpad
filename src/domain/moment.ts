// Lo que hay que enseñar mientras caminas, en cada momento. Cálculo puro: la pantalla solo lo dibuja y las órdenes salen de otro sitio.
import type { Zone } from './effort.ts';
import { zoneOf } from './effort.ts';
import type { Leg, Workout } from './workout.ts';
import { goal, total } from './workout.ts';

export const WARNING = 10;                                 // segundos de aviso antes de cada cambio
const STALE = 6000;                                        // ms sin datos a partir de los que ya no se dan por buenos

// cut: conexión perdida sin recuperar. held: en pausa. wait: la banda está parada. soon: a punto de cambiar. go: caminando.
export type Phase = 'cut' | 'held' | 'wait' | 'soon' | 'go';
export interface MomentInput {
  run: { work: Workout; el: number; paused: boolean; idle?: boolean | undefined; at?: number | undefined };   // at: cuándo se mandó el último cambio automático
  belt: { linked: boolean; control: boolean; cut: boolean; kmh?: number | undefined; inc?: number | undefined; age: number };   // age: ms desde el último dato
  auto: boolean; now: number; load?: number;               // load: lo que añade el chaleco
}
export interface Moment {
  phase: Phase; index: number; leg: Leg; next: Leg | undefined; last: boolean;
  left: number; rest: number;                              // segundos para el cambio y para terminar
  kmh: number; inc: number; measured: boolean; old: number;   // lo que se enseña, si lo dice la cinta y, si es viejo, de hace cuántos segundos
  zone: Zone; itself: boolean;                             // itself: la cinta cambiará sola
  off: boolean;                                            // la cinta no va a lo que toca en el tramo
  turn: { kmh: Turn; inc: Turn }; hint: string;
}
export type Turn = 'up' | 'down' | 'same';
const turn = (from: number, to: number, margin: number): Turn => Math.abs(to - from) <= margin ? 'same' : to > from ? 'up' : 'down';

// En qué tramo se está. Pasado el final, index es el número de tramos.
export function where(t: readonly Leg[], el: number) {
  let index = 0, start = 0;
  for (let x = t[0]; x && el >= start + x[0] * 60; x = t[index]) { start += x[0] * 60; index++; }
  return { index, start };
}

export function momentOf({ run, belt, auto, now, load }: MomentInput): Moment {
  const { t } = run.work, { index, start } = where(t, run.el), leg = t[Math.min(index, t.length - 1)] ?? [0, 1, 0] as const, next = t[index + 1];
  const left = Math.max(0, Math.ceil(start + leg[0] * 60 - run.el)), rest = Math.max(0, total(t) * 60 - run.el);
  const measured = (belt.linked || belt.cut) && belt.kmh !== undefined, kmh = measured ? belt.kmh ?? leg[1] : leg[1], inc = measured ? belt.inc ?? leg[2] : leg[2];
  const old = measured && (belt.cut || belt.age > STALE) ? Math.round(belt.age / 1000) : 0, itself = auto && belt.linked && belt.control;
  const phase: Phase = belt.cut ? 'cut' : run.paused ? 'held' : run.idle ? 'wait' : left <= WARNING && next ? 'soon' : 'go';
  const off = measured && !old && kmh > 0 && (turn(kmh, leg[1], .25) !== 'same' || belt.inc !== undefined && turn(inc, leg[2], .6) !== 'same');
  const hint = old ? 'Si no responde, usa el mando'
    : off ? itself ? now - (run.at ?? 0) < 25000 ? `Ajustando a ${goal(leg)}` : 'Este tramo, a tu ritmo' : `Pon ${goal(leg)}${belt.control ? '' : ' con el mando'}`
    : next ? `Después, ${goal(next)}` : 'Y terminas';
  return { phase, index, leg, next, last: !next, left, rest, kmh, inc, measured, old, zone: zoneOf(kmh || leg[1], inc, load), itself, off,
    turn: { kmh: turn(kmh, next?.[1] ?? kmh, .05), inc: turn(inc, next?.[2] ?? inc, .5) }, hint };
}
