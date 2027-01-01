// Con palabras: qué lleva un tramo de un entreno o una rampa de una ruta. Es lo que sale al tocar una gráfica.
import { met, slopeZone, ZONES, zoneOf } from './effort.ts';
import { clock, dec } from './format.ts';
import { LIMIT } from './limits.ts';
import type { Silhouette } from './ridge.ts';
import { FIRM, PACES, paceAt } from './routes.ts';
import type { Leg } from './workout.ts';
import { goal, total } from './workout.ts';

export interface Told { title: string; text: string }

export function describeLeg(legs: readonly Leg[], i: number, load = 1): Told | null {
  const leg = legs[i]; if (!leg) return null;
  const from = Math.round(total(legs.slice(0, i)) * 60), lasts = Math.round(leg[0] * 60), to = from + lasts, whole = [from, lasts].every(x => x % 60 === 0);
  const time = whole ? `${lasts / 60} min, del ${from / 60} al ${to / 60}` : `${clock(lasts)} min, de ${clock(from)} a ${clock(to)}`;
  return { title: goal(leg), text: `Tramo ${i + 1} de ${legs.length}. ${time}. ${ZONES[zoneOf(leg[1], leg[2], load)].name}.` };
}

// Lo que se dice de un entreno antes de tocar nada.
export function hardest(legs: readonly Leg[]) {
  const top = legs.reduce<Leg | null>((a, x) => !a || met(x[1], x[2]) > met(a[1], a[2]) ? x : a, null); if (!top) return '';
  return legs.some(x => x[2] > 0) ? `Lo más duro: ${goal(top)}` : `Todo en llano, hasta ${dec(top[1], 1)} km/h`;
}

// inclines: la cuesta que se manda a la cinta en cada rampa. exact: si no, dentro de la rampa la cuesta va y viene un punto.
export interface Climb { inclines: readonly number[]; pace: number; extra: number; skip: boolean; exact: boolean }
export function describeSlope(route: Silhouette, i: number, { inclines, pace, extra, skip, exact }: Climb): Told | null {
  const slope = route.k[i]; if (!slope) return null;
  const [km, grade] = slope, from = route.k.slice(0, i).reduce((a, x) => a + x[0], 0), to = from + km, n = dec(from, 1) === dec(to, 1) ? 2 : 1, inc = inclines[i] ?? 0, size = Math.abs(grade), percent = `${dec(size, size % 1 ? 1 : 0)} %`;
  const where = `Del km ${dec(from, n)} al ${dec(to, n)}.`, down = grade < -1;
  if (down && skip) return { title: 'Bajada quitada', text: `${where} Baja un ${percent}.` };
  const how = down ? `Baja un ${percent}, pero la cinta no baja: va en llano.` : size < .5 ? 'Llano.' : grade < 0 ? `Baja un ${percent}.` : grade > LIMIT.inc[1] ? `Sube un ${percent}, y la cinta se queda en ${LIMIT.inc[1]} %.` : `Sube un ${percent}${exact ? '' : ' de media'}.`;
  return { title: `${dec(paceAt(PACES[pace] ?? FIRM, inc, extra), 1)} km/h y ${inc} %`, text: `${where} ${how} ${ZONES[slopeZone(grade)].name}.` };
}
