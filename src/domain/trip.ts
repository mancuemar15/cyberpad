// El viaje: una meta grande que se elige, y a la que acerca todo lo que se camina, trabajando también. Por qué: docs/adr/0020.
import type { AllDays } from './days.ts';
import { dayKeys, dayOf } from './days.ts';
import { dayKey, dec, isDay, num } from './format.ts';
import type { Session } from './saved.ts';

// unit: qué acerca, los metros de subida o los kilómetros. stops: a cuánto está cada parada desde el principio. Los nombres llevan su artículo.
export interface Trip { id: string; n: string; unit: 'm' | 'km'; total: number; stops: readonly (readonly [name: string, at: number])[] }
// Altitudes y distancias aproximadas; las fuentes difieren en algún metro y en uno o dos kilómetros. De dónde salen: docs/entrenos.md.
export const TRIPS: readonly Trip[] = [
  { id: 'mulhacen', n: 'El Mulhacén desde Capileira', unit: 'm', total: 2043, stops: [['la Hoya del Portillo', 714], ['el Refugio Poqueira', 1064], ['el Mulhacén', 2043]] },
  { id: 'teide', n: 'El Teide desde el mar', unit: 'm', total: 3715, stops: [['los 1.000 metros', 1000], ['los 2.000 metros', 2000], ['los 3.000 metros', 3000], ['el Refugio de Altavista', 3260], ['La Rambleta', 3555], ['el Teide', 3715]] },
  { id: 'sarria', n: 'El Camino desde Sarria', unit: 'km', total: 114, stops: [['Portomarín', 22], ['Palas de Rei', 47], ['Arzúa', 75], ['O Pedrouzo', 95], ['Santiago', 114]] },
  { id: 'leon', n: 'El Camino desde León', unit: 'km', total: 305, stops: [['Astorga', 49], ['Ponferrada', 101], ['Villafranca del Bierzo', 125], ['O Cebreiro', 152], ['Sarria', 191], ['Arzúa', 266], ['Santiago', 305]] },
];

// Los viajes empezados, en orden: «teide@2027-01-05,sarria@2027-02-20». El último es el de ahora.
const list = (trips: string) => trips ? trips.split(',').map(x => { const [id = '', from = ''] = x.split('@'); return { id, from }; }) : [], KEEP = 20;
export const isTrips = (x: unknown): x is string => typeof x === 'string' && x.length < 800 && list(x).every(y => TRIPS.some(t => t.id === y.id) && isDay(y.from));
export const startTrip = (trips: string, id: string, now: Date) => list(trips).at(-1)?.id === id ? trips : [...list(trips), { id, from: dayKey(now) }].slice(-KEEP).map(x => `${x.id}@${x.from}`).join(',');

// Volver tras unos días sin entrenar: se premia, no se reprocha. Devuelve cuántos días hace, o 0 si no toca.
const AWAY = 4, apart = (a: string, b: string) => Math.round((+new Date(`${b}T12:00`) - +new Date(`${a}T12:00`)) / 864e5), trains = (x: Session) => !!x.ok && !x.desk;
const trained = (log: readonly Session[], marks: string) => [...log.filter(trains).map(x => dayKey(new Date(x.d))), ...marks.split(',').map(x => x.slice(0, 10)).filter(isDay)].sort();
const since = (days: readonly string[], day: string) => { const last = days.findLast(x => x <= day), gap = last ? apart(last, day) : 0; return gap >= AWAY ? gap : 0; };
export const comeback = (log: readonly Session[], marks: string, now: Date) => since(trained(log, marks), dayKey(now));
export const sayDays = (days: number, trip: boolean) => `Vuelves tras ${days} días: hoy${trip ? ' lo que camines cuenta doble en tu viaje' : ', con 20 minutos ya cuenta'}.`;

export interface Going { trip: Trip; done: number; left: number; next: string; over: boolean; bonus: number; figure: string; unit: string; text: string; short: string; passed: (before: number) => string }
interface Source extends AllDays { trip: string; log: readonly Session[]; marks: string }
// live: la sesión en marcha, que aún no está en el historial. Sus metros ya están en el día; aquí solo cuenta si van dobles.
export function tripOf(me: Source, now: Date, live?: { up: number; km: number }): Going | null {
  const last = list(me.trip).at(-1), trip = TRIPS.find(x => x.id === last?.id); if (!last || !trip) return null;
  const pick = (x: { up?: number; km?: number }) => (trip.unit === 'm' ? x.up : x.km) ?? 0, days = trained(me.log, me.marks), say = (x: number) => trip.unit === 'm' ? `${num(x)} m` : `${dec(x, 1)} km`;
  let bonus = live && comeback(me.log, me.marks, now) ? pick(live) : 0; const seen = new Set<string>();
  for (const x of me.log.filter(trains)) { const day = dayKey(new Date(x.d)); if (day < last.from || seen.has(day)) continue; seen.add(day); if (since(days.filter(y => y < day), day)) bonus += pick(x); }
  const sum = dayKeys(me).filter(k => k >= last.from).reduce((a, k) => a + pick(dayOf(me, k)), 0) + bonus, done = Math.min(sum, trip.total), [next, at] = trip.stops.find(x => x[1] > done) ?? [trip.n, trip.total], over = done >= trip.total, left = at - done;
  return {
    trip, done, left, next, over, bonus, figure: trip.unit === 'm' ? num(done) : dec(done, 1), unit: `de ${num(trip.total)} ${trip.unit}`, text: over ? 'Has llegado. Elige el siguiente.' : `Te faltan ${say(left)} para ${next}.`,
    short: over ? '' : `A ${say(left)} ${next.startsWith('el ') ? 'd' : 'de '}${next}`, passed: before => trip.stops.findLast(x => before < x[1] && x[1] <= done)?.[0] ?? '',
  };
}

// Lo que mide un viaje y lo que se tarda al ritmo de las últimas cuatro semanas.
export function sayLong({ unit, total }: Trip, all: AllDays, now: Date) {
  const from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27)), walked = dayKeys(all).filter(k => k >= from).reduce((a, k) => a + (unit === 'm' ? dayOf(all, k).up : dayOf(all, k).km), 0), weeks = Math.max(1, Math.round(total / (walked / 4)));
  return `${num(total)} ${unit}${unit === 'm' ? ' de subida' : ''}${walked && weeks < 100 ? `, ${weeks === 1 ? 'una semana' : `unas ${weeks} semanas`} a tu ritmo` : ''}.`;
}
