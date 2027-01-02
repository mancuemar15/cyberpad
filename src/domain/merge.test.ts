import { describe, expect, test } from 'vitest';
import { EMPTY } from './days.ts';
import { merge } from './merge.ts';
import type { Context } from './merge.ts';
import { clean, restore } from './saved.ts';
import type { Me } from './saved.ts';

const DEV = 'esteeste', FAR = 'otrootro', day = (s: number) => ({ ...EMPTY, s }), nothing: Context = { truth: false, pending: { log: new Set(), days: new Set(), routes: new Set() }, running: false, counting: false };
const me = (x: Partial<Me>): Me => ({ ...restore({}, DEV), ...x }), join = (a: Me, o: object, c: Partial<Context> = {}) => merge(a, clean(o, DEV), { ...nothing, ...c });
const entry = (d: number, x = {}) => ({ d, s: 60, ...x });

describe('días', () => {
  test('los de cada aparato van por separado y se queda el mayor', () => { const { me: o } = join(me({ days: { '2026-01-02': day(100) } }), { by: { [DEV]: { '2026-01-02': day(50) }, [FAR]: { '2026-01-02': day(70) } } }); expect(o.days['2026-01-02']?.s).toBe(100); expect(o.far[FAR]?.['2026-01-02']?.s).toBe(70); });
  test('si manda la base de datos, los de otro aparato se sustituyen, salvo lo pendiente de subir', () => {
    const a = me({ far: { [FAR]: { '2026-01-02': day(100), '2026-01-03': day(100) } } }), o = { by: { [FAR]: { '2026-01-02': day(50), '2026-01-03': day(50) } } };
    const r = join(a, o, { truth: true, pending: { ...nothing.pending, days: new Set([`${FAR}/2026-01-03`]) } }).me.far[FAR]; expect([r?.['2026-01-02']?.s, r?.['2026-01-03']?.s]).toEqual([50, 100]);
  });
});
describe('sesiones', () => {
  test('se suman sin repetir, en orden', () => { expect(join(me({ log: [entry(1), entry(3)] }), { log: [entry(2), entry(3)] }).me.log.map(x => x.d)).toEqual([1, 2, 3]); });
  test('dos aparatos en el mismo instante: se conservan las dos', () => { expect(join(me({ log: [entry(5, { by: DEV })] }), { log: [entry(5, { by: FAR })] }).me.log).toHaveLength(2); });
  test('una corregida en la base de datos sustituye a la de aquí, si ya estaba subida', () => {
    const a = me({ log: [entry(5, { n: 'Vieja' })] }), o = { log: [entry(5, { n: 'Corregida' })] }; expect(join(a, o, { truth: true }).me.log[0]?.n).toBe('Corregida'); expect(join(a, o, { truth: true, pending: { ...nothing.pending, log: new Set([5]) } }).me.log[0]?.n).toBe('Vieja');
  });
});
describe('ajustes', () => {
  test('vale el último cambio', () => { const a = me({ kg: 70, at: { ...me({}).at, kg: 10 } }); expect(join(a, { kg: 75, at: { kg: 20 } }).me.kg).toBe(75); expect(join(a, { kg: 75, at: { kg: 5 } }).me.kg).toBe(70); });
  test('otro aparato no cambia cómo se comporta la cinta a mitad de sesión', () => { const r = join(me({}), { auto: true, at: { auto: 50 } }, { running: true }); expect(r.me.auto).toBe(false); expect(r.all).toBe(false); expect(join(me({}), { auto: true, at: { auto: 50 } }).me.auto).toBe(true); });
});
test('la cinta sigue por donde la dejó el otro aparato, salvo que aquí ya esté contando', () => { const o = { belt: { s: 9, m: 9, n: 9, c: 0, at: 50 } }; expect(join(me({}), o).me.belt?.at).toBe(50); expect(join(me({}), o, { counting: true }).me.belt).toBeNull(); });
test('no modifica lo que recibe', () => { const a = me({ log: [entry(1)], days: { '2026-01-02': day(1) } }), copy = structuredClone(a); join(a, { i: 5, at: { i: 9 }, log: [entry(2)], by: { [DEV]: { '2026-01-02': day(9) } } }); expect(a).toEqual(copy); });

test('la dureza de los días duros llega de otro aparato, y uno que aún no la tiene no la borra', () => { expect(join(me({}), { steep: 4, at: { steep: 50 } }).me.steep).toBe(4); expect(join(me({ steep: 4, at: { ...me({}).at, steep: 50 } }), { off: 1, at: { off: 90 } }).me).toMatchObject({ off: 1, steep: 4 }); });

test('si la base de datos aún no sabe de chalecos, no se pierde el de aquí', () => { const a = me({ log: [entry(5, { v: 8 })] }); expect(join(a, { log: [entry(5)] }, { truth: true }).me.log[0]).toMatchObject({ v: 8 }); expect(join(a, { log: [entry(5, { v: 6 })] }, { truth: true }).me.log[0]).toMatchObject({ v: 6 }); });
test('dos sesiones del mismo milisegundo salen en el mismo orden en los dos aparatos', () => { const a = entry(5, { by: 'zzzzzz' }), b = entry(5, { by: 'aaaaaa' }), order = (mine: typeof a, theirs: typeof a) => join(me({ log: [mine] }), { log: [theirs] }, { truth: true, pending: { log: new Set([5]), days: new Set(), routes: new Set() } }).me.log.map(x => x.by); expect(order(a, b)).toEqual(['aaaaaa', 'zzzzzz']); expect(order(b, a)).toEqual(['aaaaaa', 'zzzzzz']); });
