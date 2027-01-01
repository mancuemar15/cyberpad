import { expect, test } from 'vitest';
import { ridge, silhouetteOf, trace } from './ridge.ts';

const R = silhouetteOf([[1, 1], [1, 5], [2, 12]]);

test('una ruta sin archivo saca su perfil de las pendientes', () => { expect(R.km).toBe(4); expect(R.up).toBe(300); expect(R.alt[0]).toBe(0); expect(R.alt.at(-1)).toBeCloseTo(300); });
test('cada tramo lleva el color de su cuesta', () => { expect(ridge(R).map(x => x.zone)).toEqual(['easy', 'mid', 'hard']); for (const x of ridge(R)) expect(x.d).not.toMatch(/NaN|undefined/); });
test('solo se resalta la etapa elegida', () => { expect(ridge(R, 1, 2).map(x => x.on)).toEqual([false, true, false]); expect(ridge(R).every(x => x.on)).toBe(true); });
test('un recorrido llano no divide entre cero', () => { for (const x of ridge(silhouetteOf([[3, 0]]))) expect(x.d).not.toMatch(/NaN|Infinity/); });
test('el mapa cabe entero y guarda las proporciones', () => {
  const xy = Array.from({ length: 160 }, (_, i): [number, number] => [42 + i * 1e-4, -7 + i * 1e-4]), t = trace(xy, .25, .5, { width: 400, height: 200, margin: 10 });
  const p = t.all.split(' ').map(x => x.split(',').map(Number)); expect(p).toHaveLength(160); for (const [x, y] of p) { expect(x).toBeGreaterThanOrEqual(10); expect(x).toBeLessThanOrEqual(390); expect(y).toBeGreaterThanOrEqual(10); expect(y).toBeLessThanOrEqual(190); }
  expect(t.now.split(' ').length).toBeLessThan(45);
});
