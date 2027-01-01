import { expect, test } from 'vitest';
import { add, count, dayOf, EMPTY } from './days.ts';

const day = (x: object) => ({ ...EMPTY, ...x });

test('sumar y restar no baja de cero ni toca lo que había', () => {
  const days = { a: day({ s: 10 }) }; expect(add(days, 'a', { s: 5, km: 1 })).toEqual({ a: day({ s: 15, km: 1 }) }); expect(add(days, 'a', { s: 50 }, -1)).toEqual({ a: day({ s: 0 }) }); expect(days).toEqual({ a: day({ s: 10 }) });
});
test('un día suma todos los aparatos, pero la misma caminata copiada cuenta una vez', () => {
  const x = day({ s: 10, km: 1, up: 2 }); expect(dayOf({ days: { a: x }, far: { z: { a: x }, y: { a: day({ s: 5 }) } } }, 'a').s).toBe(15);
});
test('de los contadores de la cinta solo cuenta lo nuevo', () => {
  const first = count(null, { kmh: 0, s: 100, m: 90, steps: 150 }, 1000, 0); expect(first.day.steps).toBe(0);
  const next = count(first.mark, { kmh: 3, inc: 10, s: 110, m: 100, steps: 170 }, 2000, 74); expect([next.day.s, next.day.km, next.day.steps]).toEqual([10, .01, 20]); expect(next.day.up).toBeCloseTo(.995, 2); expect(next.day.k).toBeGreaterThan(0);
});
test('si los contadores vuelven a cero con la banda en marcha, todo es nuevo', () => {
  const o = count({ s: 500, m: 400, n: 900, c: 0, at: 1000 }, { kmh: 3, s: 5, m: 4, steps: 8 }, 2000, 0); expect([o.day.s, o.day.steps]).toEqual([5, 8]);
});
