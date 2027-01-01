import { expect, test } from 'vitest';
import { build } from './plan.ts';
import { buildDesk, DESK, GRADES, MINUTES, SHAPES } from './desk.ts';
import { LIMIT } from './limits.ts';
import { buildRoute, EFFORT, PACES, paceAt, ROUTES } from './routes.ts';
import { total } from './workout.ts';
import type { Leg } from './workout.ts';

const inside = (t: readonly Leg[], name: string) => { for (const [m, k, i] of t) expect(m > 0 && k >= LIMIT.kmh[0] && k <= LIMIT.kmh[1] && i >= LIMIT.inc[0] && i <= LIMIT.inc[1] && Number.isInteger(i), `${name}: ${m} min, ${k} km/h, ${i} %`).toBe(true); };

test('ninguna sesión, ruta ni modo de trabajo se sale de los límites de la cinta', () => {
  for (const off of [-3, 0, 2]) {
    for (let i = 0; i < 20; i++) for (const seed of [1, 7, 999]) inside(build(i, off, seed).t, `plan ${i}`);
    for (const r of ROUTES.flatMap(g => g.stages)) for (const pace in PACES) for (const extra of EFFORT) inside(buildRoute(r.id, Number(pace), off, [], extra).t, r.id);
  }
  for (const d in DESK) for (const m of MINUTES) for (const g in GRADES) for (const s in SHAPES) { const w = buildDesk(Number(d), m, Number(g), Number(s)); inside(w.t, w.n); expect(total(w.t)).toBeCloseTo(m, 2); }
});
test('trabajando se puede caminar hasta dos horas, sin más velocidad ni más cuesta que en una', () => {
  const top = (min: number) => { const { t } = buildDesk(0, min, 2, 1); return [Math.max(...t.map(x => x[1])), Math.max(...t.map(x => x[2]))]; };
  expect(MINUTES).toEqual([20, 30, 45, 60, 90, 120]); for (const min of [90, 120]) { expect(total(buildDesk(0, min, 2, 1).t)).toBeCloseTo(min, 2); expect(top(min)).toEqual(top(60)); }
});
test('velocidades de cada ritmo según la cuesta', () => {
  const want: Record<number, number[]> = { 0: [4, 4.8, 5.5], 2: [4, 4.8, 5.5], 4: [3.7, 4.8, 5.5], 6: [3, 4, 5], 8: [2.6, 3.4, 4.3], 10: [2.2, 3, 3.7], 12: [2, 2.7, 3.3], 14: [2, 2.4, 3] };
  for (const inc in want) expect(PACES.map(p => paceAt(p, Number(inc))), `${inc} %`).toEqual(want[inc]);
});
test('más cuesta nunca es más velocidad, más esfuerzo nunca es menos, y el ajuste no toca el llano', () => {
  for (const p of PACES) for (let e = EFFORT[0]; e <= EFFORT[1]; e++) for (let inc = 0; inc <= 14; inc++) {
    const k = paceAt(p, inc, e); expect(k).toBeGreaterThanOrEqual(2); expect(k).toBeLessThanOrEqual(p.top);
    if (inc) expect(k).toBeLessThanOrEqual(paceAt(p, inc - 1, e)); else expect(k).toBe(p.top);
    if (e < EFFORT[1]) expect(k).toBeLessThanOrEqual(paceAt(p, inc, e + 1));
  }
});
test('cada etapa de la web dice su nombre corto, sin repetir el de la ruta', () => {
  const o = ROUTES[0]!; expect(o.name).toBe('O Cebreiro'); expect(o.stages.map(s => s.title)).toEqual(['Las Herrerías a La Faba', 'La Faba a Laguna de Castilla', 'Laguna de Castilla a O Cebreiro']);
  expect(o.stages[0]!.n).toBe('O Cebreiro 1: Las Herrerías a La Faba');
});
