import { describe, expect, test } from 'vitest';
import { byZone, tough } from './workout.ts';
import { build, COOL, WARM } from './plan.ts';
import { buildDesk, DESK, GRADES, MINUTES, SHAPES } from './desk.ts';
import { LIMIT } from './limits.ts';
import { buildRoute, EFFORT, PACES, paceAt, ROUTES } from './routes.ts';
import { total } from './workout.ts';
import type { Leg } from './workout.ts';

const inside = (t: readonly Leg[], name: string) => { for (const [m, k, i] of t) expect(m > 0 && k >= LIMIT.kmh[0] && k <= LIMIT.kmh[1] && i >= LIMIT.inc[0] && i <= LIMIT.inc[1] && Number.isInteger(i), `${name}: ${m} min, ${k} km/h, ${i} %`).toBe(true); };

test('ninguna sesión, ruta ni modo de trabajo se sale de los límites de la cinta', () => {
  for (const off of [-3, 0, 2]) {
    for (let i = 0; i < 20; i++) for (const seed of [1, 7, 999]) for (const steep of [null, -3, 6]) inside(build(i, off, seed, steep).t, `plan ${i}`);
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

describe('los días duros llegan al 14 %', () => {
  const top = (i: number, off = 0, steep: number | null = null) => Math.max(...build(i, off, 7, steep).t.map(x => x[2]));
  test('las cuestas, solas, en la tercera semana', () => { expect([1, 6, 11, 16].map(i => top(i))).toEqual([10, 12, 14, 8]); });
  test('los intervalos, al responder que son fáciles', () => { expect([3, 8, 13, 18].map(i => top(i))).toEqual([6, 7, 8, 5]); expect([3, 8, 13].map(i => top(i, 0, 6))).toEqual([12, 13, 14]); });
  test('la semana de descarga sigue siendo de descarga', () => { for (const i of [16, 18]) expect(top(i, 0, 6)).toBeLessThanOrEqual(11); });
  test('la base, el paseo y la ruta larga no se enteran', () => { for (const i of [0, 2, 4, 10, 12, 14]) expect(build(i, 1, 7, 6)).toEqual(build(i, 1, 7)); });
  test('si aún no se han ajustado aparte, siguen la dureza de siempre', () => { expect(build(3, 2, 7)).toEqual(build(3, 0, 7, 2)); });
});

test('lo que dura cada sesión: se alargan la base y la ruta larga, no los días duros', () => {
  const week = (w: number) => [0, 1, 2, 3, 4].map(d => total(build(w * 5 + d, 0, 7).t));
  expect([0, 1, 2, 3].map(week)).toEqual([[50, 38, 40, 40, 62], [55, 45, 40, 40, 66], [60, 45, 40, 46, 70], [50, 38, 40, 40, 54]]);
});
describe('más tiempo', () => {
  const of = (i: number, more: number) => build(i, 0, 7, null, more), plain = (i: number) => build(i, 0, 7);
  test('suma justo esos minutos, sin salirse de la cinta', () => { for (let i = 0; i < 20; i++) for (const more of [15, 30, 45]) { const x = of(i, more); expect(total(x.t) - total(plain(i).t), `${i}`).toBe(more); expect(x.more).toBe(more); inside(x.t, `${i}+${more}`); } expect(of(0, 0)).toEqual(plain(0)); });
  test('los días duros se alargan en suave y al final: ni más dureza ni más minutos fuertes', () => { for (const i of [1, 3, 11, 13]) { const x = of(i, 30), y = plain(i); expect(tough(x.t)).toBe(tough(y.t)); expect(byZone(x.t)).toEqual({ ...byZone(y.t), easy: byZone(y.t).easy + 30 }); expect(x.t.slice(0, y.t.length - 2)).toEqual(y.t.slice(0, -2)); } });
  test('la base y la ruta larga siguen al mismo ritmo', () => { expect(byZone(of(0, 30).t).mid).toBe(byZone(plain(0).t).mid + 30); expect(byZone(of(4, 30).t).mid).toBe(byZone(plain(4).t).mid + 30); });
});
describe('varias etapas seguidas', () => {
  const go = (id: string, n: number) => buildRoute(id, 1, 0, [], 0, n), body = (w: { t: readonly Leg[] }) => w.t.slice(WARM.length, -COOL.length);
  test('un solo calentamiento y las mismas cuestas que por separado', () => { const all = go('c1', 3); expect(body(all)).toEqual(['c1', 'c2', 'c3'].flatMap(id => [...body(go(id, 1))])); expect(all.t.slice(0, WARM.length)).toEqual(WARM); expect(all).toMatchObject({ n: 'O Cebreiro: etapas 1 a 3', id: 'c1', real: true, route: true }); });
  test('dos se dicen con «y», y no pasa de la última', () => { expect(go('a4', 2).n).toBe('Alpe d’Huez: etapas 4 y 5'); expect(go('a4', 9)).toEqual(go('a4', 2)); expect(go('c1', 1).n).toBe('O Cebreiro 1: Las Herrerías a La Faba'); });
  test('los retos van de uno en uno', () => { expect(go('r1', 3)).toEqual(go('r1', 1)); });
});
