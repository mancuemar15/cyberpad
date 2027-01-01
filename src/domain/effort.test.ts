import { expect, test } from 'vitest';
import { kcalMin, met, slopeZone, zoneOf } from './effort.ts';

test('zonas de esfuerzo en sus fronteras: 3,6 y 5,7 MET', () => {
  expect(zoneOf(3.5, 2)).toBe('easy'); expect(zoneOf(4.8, 5)).toBe('mid'); expect(zoneOf(4, 10)).toBe('hard');
  for (let inc = 0; inc <= 14; inc++) { const m = met(4, inc); expect(zoneOf(4, inc)).toBe(m < 3.6 ? 'easy' : m < 5.7 ? 'mid' : 'hard'); }
});
test('en una ruta, el color de cada cuesta: hasta 2 %, de 3 a 8 % y más de 8 %', () => {
  expect([-9, 0, 2].map(slopeZone)).toEqual(['easy', 'easy', 'easy']); expect([3, 8].map(slopeZone)).toEqual(['mid', 'mid']); expect([9, 14, 30].map(slopeZone)).toEqual(['hard', 'hard', 'hard']);
});
test('calorías de una caminata conocida', () => { expect(kcalMin(4.8, 0, 70)).toBeCloseTo(4.03, 1); });
