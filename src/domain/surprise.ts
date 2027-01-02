// Una sorpresa a mitad de sesión: un muro o un esprint cortos, que se aceptan con un toque o se dejan pasar. Nunca en un día suave. Por qué:
// docs/adr/0020.
import { FAST, met, slopeFor, speedFor, zoneOf } from './effort.ts';
import { dec } from './format.ts';
import { clamp, LIMIT } from './limits.ts';
import { HARD_DAYS, SHORTEST } from './plan.ts';
import type { Leg, Workout } from './workout.ts';
import { total } from './workout.ts';

export const OPEN = 20, DEAF = 1.5;                        // segundos que espera la respuesta, y los primeros, en los que un toque iba para el botón de antes
// at: en qué segundo de la sesión sale. ask y text: lo que se lee. said: lo que se oye.
export interface Surprise { kind: 'wall' | 'sprint'; at: number; leg: Leg; ask: string; text: string; said: string }
interface Walking { work: Workout; i: number; custom: boolean; start: number }

// Cuándo: con un minuto de descanso ya hecho, o recién empezada una rampa en una ruta, que no tiene descansos.
function spot(t: readonly Leg[], route: boolean) {
  const all = total(t) * 60; let from = 0;
  for (const [j, x] of t.entries()) { const at = from + (route ? 30 : 60), part = at / all, next = t[j + 1]; if (part > .38 && part < .72 && (route || zoneOf(x[1], x[2]) === 'easy' && x[0] >= 2 && next && zoneOf(next[1], next[2]) !== 'easy')) return at; from += x[0] * 60; }
  return null;
}
// La hora de empezar decide si hay y cuál: así no se sabe de antemano, pero al recargar sigue siendo la misma.
export function surpriseOf({ work, i, custom, start }: Walking, load = 1): Surprise | null {
  const route = !!work.route, dice = Math.floor(start / 1000) * 2654435761 % 4294967296 / 4294967296; if (custom || work.desk || route && !work.real || !route && (!HARD_DAYS.includes(i % 5) || Math.floor(i / 5) % 4 === 3) || total(work.t) <= SHORTEST || dice > .66) return null;
  const at = spot(work.t, route); if (at === null) return null;
  const want = Math.min(8.2, Math.max(...work.t.map(x => met(x[1], x[2], load))) + .7), top = LIMIT.inc[1], tenth = (x: number) => Math.round(x * 10) / 10;
  if (dice < .33) { const kmh = tenth(clamp(speedFor(want, top, load), [2.5, FAST])); return { kind: 'wall', at, leg: [2, kmh, top], ask: '¿Un muro?', text: `2 min al ${top}\u00a0%, a ${dec(kmh, 1)}\u00a0km/h`, said: `¿Un muro de dos minutos al ${top} por ciento? Es opcional.` }; }
  const inc = Math.round(clamp(slopeFor(want, FAST, load), LIMIT.inc)); return { kind: 'sprint', at, leg: [1, FAST, inc], ask: '¿Un esprint?', text: `1 min a ${dec(FAST, 1)}\u00a0km/h y ${inc}\u00a0%`, said: '¿Un esprint de un minuto? Es opcional.' };
}

// Mete un tramo justo donde se va, a los el segundos. Lo que quedaba del de ahora sigue después.
export function insert(t: readonly Leg[], el: number, leg: Leg): readonly Leg[] {
  let from = 0;
  return t.flatMap((x): Leg[] => { const a = from, b = from += x[0] * 60; if (el < a || el >= b) return [x]; const gone = Math.round(el - a) / 60; return [...gone > 0 ? [[gone, x[1], x[2]] as const] : [], leg, [x[0] - gone, x[1], x[2]]]; });
}
