import { describe, expect, test } from 'vitest';
import { EMPTY } from './days.ts';
import { clean, pack, restore, START } from './saved.ts';
import type { Me } from './saved.ts';

const day = (x: object) => ({ ...EMPTY, ...x }), me = (x: Partial<Me> = {}): Me => ({ ...restore({}, 'esteeste'), ...x });

test('lo guardado se conserva tal cual', () => {
  const o = { i: 7, off: 1, seed: 9, kg: 75, snd: false, min: 45, log: [{ d: 1000, n: 'Base', s: 1800 }], dev: 'abcdef12', days: { '2026-01-02': day({ s: 100 }) }, belt: { s: 1, m: 2, n: 3, c: 4, at: 5 }, on: true, name: 'URTM051' };
  expect(restore(o, 'otrootro')).toMatchObject(o);
});
test('lo imposible se descarta y el resto sigue', () => {
  const c = clean({ i: 99, d: 50, h: -1, mix: 'x', pace: 9, min: 3, kg: '80', log: [null, 3, { d: 'x' }, { d: 5, s: 60, km: 'x', n: 5, p: [[1]], raro: 1 }], days: { a: 1, '2026-01-01': null, '2026-01-02': { s: 'x' } }, far: 7, belt: [] }, 'esteeste');
  expect(c.log).toEqual([{ d: 5, s: 60 }]); expect(c.by).toEqual({ esteeste: { '2026-01-02': EMPTY } }); expect(c.belt).toBeNull(); for (const f of ['i', 'd', 'h', 'mix', 'pace', 'min', 'kg'] as const) expect(c[f]).toBeUndefined();
});
test('un historial anterior al registro por días los reconstruye', () => { expect(restore({ log: [{ d: +new Date(2026, 0, 5, 12), s: 1800, km: 2 }] }, 'esteeste').days['2026-01-05']).toMatchObject({ s: 1800, km: 2 }); });
test('una ruta quitada se recuerda como quitada, y una rota no entra', () => { expect(clean({ routes: { aaaaaaaa: { at: 1, v: null }, bbbbbbbb: { at: 2, v: { n: 'x' } } } }, 'esteeste').routes).toEqual({ aaaaaaaa: { at: 1, v: null } }); });
test('la copia lleva todo lo que hace falta y se puede volver a leer', () => {
  const a = me({ i: 6, kg: 70, log: [{ d: 1000, s: 60 }], days: { '2026-01-02': day({ s: 100 }) } }), c = clean(JSON.parse(pack(a)) as object, 'otrootro');
  expect([c.i, c.kg, c.log, c.by]).toEqual([6, 70, a.log, { esteeste: a.days }]); expect(pack(a)).toMatch(/^\{"cyberpad":1,/);
});
test('los minutos de trabajo elegidos antes siguen valiendo, y los nuevos se recuerdan', () => { for (const min of [20, 30, 45, 60, 90, 120]) expect(clean({ min }, 'esteeste').min).toBe(min); expect(clean({ min: 75 }, 'esteeste').min).toBeUndefined(); });
test('los valores de fábrica están dentro de lo válido', () => { const c = clean(START, 'esteeste'); for (const f of Object.keys(START) as (keyof typeof START)[]) expect(c[f] ?? null, f).toBe(START[f]); });

describe('dureza de los días duros', () => {
  test('en datos de antes no está, y no pisa la de otro aparato', () => { const o = restore({ i: 3, off: 2, at: { i: 5, off: 5 }, log: [{ d: 1000, s: 1800, ok: true }] }, 'esteeste'); expect(o).toMatchObject({ i: 3, off: 2, steep: null }); expect(o.at.steep).toBe(0); });
  test('se guarda y se vuelve a leer', () => { const o = restore({ steep: 5, at: { steep: 9 } }, 'esteeste'); expect([o.steep, o.at.steep]).toEqual([5, 9]); expect(restore(JSON.parse(pack(o)), 'esteeste').steep).toBe(5); });
  test('lo imposible no entra', () => { for (const steep of [7, -4, 1.5, '2', null]) expect(restore({ steep }, 'esteeste').steep).toBeNull(); });
});

describe('marcas de lo que la cinta no ve', () => {
  test('en datos de antes no hay, y no pisan las de otro aparato', () => { const o = restore({ i: 3, at: { i: 5 }, log: [{ d: 1000, s: 1800, ok: true }] }, 'esteeste'); expect(o.marks).toBe(''); expect(o.at.marks).toBe(0); });
  test('se guardan y se vuelven a leer, y lo imposible no entra', () => { const marks = '2027-01-06F,2027-01-08F10,2027-01-09L', o = restore({ marks, at: { marks: 9 } }, 'esteeste'); expect([o.marks, o.at.marks]).toEqual([marks, 9]); expect(restore(JSON.parse(pack(o)), 'esteeste').marks).toBe(marks); for (const x of ['hola', '2027-01-06', '2027-01-06X', '2027-01-06F5', '2027-01-06L6', 7, null, `${marks},`]) expect(restore({ marks: x }, 'esteeste').marks).toBe(''); });
});

test('los kilos del chaleco de una sesión se conservan, y los imposibles no entran', () => { const log = (v: unknown) => clean({ log: [{ d: 1000, s: 60, v }] }, 'esteeste').log[0]; expect(log(8)).toMatchObject({ v: 8 }); for (const v of [0, 5, 11, 7.5, '8']) expect(log(v)).not.toHaveProperty('v'); });

test('el viaje se guarda y se vuelve a leer, y uno imposible no entra', () => { const trip = 'teide@2027-01-05,sarria@2027-02-20', o = restore({ trip, at: { trip: 9 } }, 'esteeste'); expect([o.trip, o.at.trip]).toEqual([trip, 9]); expect(restore(JSON.parse(pack(o)), 'esteeste').trip).toBe(trip); expect(restore({ i: 3, at: { i: 5 } }, 'esteeste')).toMatchObject({ trip: '' }); for (const x of ['luna@2027-01-05', 'teide', 7]) expect(restore({ trip: x }, 'esteeste').trip).toBe(''); });
