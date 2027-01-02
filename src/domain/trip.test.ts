import { describe, expect, test } from 'vitest';
import type { Session } from './saved.ts';
import { comeback, isTrips, sayDays, sayLong, startTrip, TRIPS, tripOf } from './trip.ts';

const at = (day: number, hour = 18) => new Date(2027, 0, day, hour), key = (day: number) => `2027-01-${String(day).padStart(2, '0')}`, day = (up: number, km = 3) => ({ s: 1800, km, steps: 0, up, k: 0 });
const did = (d: number, x: Partial<Session> = {}): Session => ({ d: +at(d), s: 2400, n: 'Base', ok: true, up: 100, km: 3, ...x });
const me = (trip: string, days: Record<string, ReturnType<typeof day>> = {}, log: Session[] = [], marks = '') => ({ trip, days, far: {}, log, marks });

describe('los viajes', () => {
  test('cada uno tiene sus paradas en orden y acaba en la meta', () => { for (const t of TRIPS) { const all = t.stops.map(x => x[1]); expect(all).toEqual([...all].sort((a, b) => a - b)); expect(all.at(-1)).toBe(t.total); expect(new Set(t.stops.map(x => x[0])).size).toBe(all.length); } expect(new Set(TRIPS.map(t => t.id)).size).toBe(TRIPS.length); });
  test('se elige uno y cuenta desde ese día; el anterior se recuerda', () => { const a = startTrip('', 'teide', at(5)); expect(a).toBe('teide@2027-01-05'); const b = startTrip(a, 'sarria', at(9)); expect(b).toBe('teide@2027-01-05,sarria@2027-01-09'); expect(startTrip(b, 'sarria', at(12))).toBe(b); expect([a, b, ''].every(isTrips)).toBe(true); for (const x of ['teide', 'nada@2027-01-05', 'teide@ayer', 7]) expect(isTrips(x)).toBe(false); });
  test('suma lo de cada día desde que empezó, trabajando también, y dice la próxima parada', () => {
    expect(tripOf(me(''), at(9))).toBeNull(); const t = tripOf(me('teide@2027-01-05', { [key(4)]: day(900), [key(5)]: day(400), [key(7)]: day(450) }), at(9))!; expect(t).toMatchObject({ done: 850, left: 150, next: 'los 1.000 metros', over: false }); expect(t.text).toBe('Te faltan 150 m para los 1.000 metros.');
    const c = tripOf(me('sarria@2027-01-05', { [key(5)]: day(0, 12), [key(6)]: day(0, 12.4) }), at(9))!; expect(c).toMatchObject({ next: 'Palas de Rei' }); expect(c.text).toBe('Te faltan 22,6 km para Palas de Rei.'); expect(c.figure).toBe('24,4'); expect(c.unit).toBe('de 114 km');
  });
  test('al caminar, lo que falta cabe en una línea', () => { const t = (trip: string, d: ReturnType<typeof day>) => tripOf(me(`${trip}@2027-01-05`, { [key(6)]: d }), at(9))!.short; expect(t('teide', day(3218))).toBe('A 42 m del Refugio de Altavista'); expect(t('mulhacen', day(700))).toBe('A 14 m de la Hoya del Portillo'); expect(t('sarria', day(0, 21.25))).toBe('A 0,8 km de Portomarín'); expect(t('mulhacen', day(9999))).toBe(''); });
  test('dice cuánto se tarda a tu ritmo, si se sabe', () => { const days = Object.fromEntries([1, 3, 5, 7].map(d => [key(d), day(250)])); expect(sayLong(TRIPS.find(x => x.id === 'mulhacen')!, { days, far: {} }, at(9))).toBe('2.043 m de subida, unas 8 semanas a tu ritmo.'); expect(sayLong(TRIPS.find(x => x.id === 'sarria')!, { days: {}, far: {} }, at(9))).toBe('114 km.'); });
  test('al llegar, lo dice', () => { const t = tripOf(me('mulhacen@2027-01-05', { [key(6)]: day(2100) }), at(9))!; expect(t).toMatchObject({ over: true, done: 2043 }); expect(t.text).toBe('Has llegado. Elige el siguiente.'); });
  test('cuenta qué se ha pasado en una sesión', () => { const t = (up: number) => tripOf(me('mulhacen@2027-01-05', { [key(6)]: day(up) }), at(9))!; expect(t(800).passed(700)).toBe('la Hoya del Portillo'); expect(t(800).passed(790)).toBe(''); expect(t(2100).passed(1000)).toBe('el Mulhacén'); });
});
describe('volver', () => {
  test('tras cuatro días sin entrenar, lo de ese día cuenta doble; sin rachas ni reproches', () => {
    expect(comeback([did(1)], '', at(4))).toBe(0); expect(comeback([did(1)], '', at(5))).toBe(4); expect(comeback([], '', at(5))).toBe(0); expect(comeback([did(1), did(4, { desk: true })], '', at(5))).toBe(4); expect(comeback([did(1)], '2027-01-03F', at(5))).toBe(0); expect(comeback([did(1), did(3, { ok: false })], '', at(5))).toBe(4); expect(sayDays(5, true)).toBe('Vuelves tras 5 días: hoy lo que camines cuenta doble en tu viaje.'); expect(sayDays(5, false)).toBe('Vuelves tras 5 días: hoy, con 20 minutos ya cuenta.');
  });
  test('el doble se suma solo en la sesión de vuelta, y solo una vez al día', () => { const log = [did(5), did(6), did(11), did(11, { d: +at(11, 20) }), did(12)], t = tripOf(me('teide@2027-01-05', { [key(5)]: day(100), [key(6)]: day(100), [key(11)]: day(200), [key(12)]: day(100) }, log), at(12))!; expect(t.done).toBe(600); expect(t.bonus).toBe(100); });
  test('mientras se camina cuenta ya el doble de lo que se lleva', () => { const t = tripOf(me('teide@2027-01-05', { [key(5)]: day(100), [key(11)]: day(60) }, [did(5)]), at(11), { up: 60, km: 2 })!; expect(t.done).toBe(220); });
});
