import { describe, expect, test } from 'vitest';
import { met } from './effort.ts';
import { LIMIT } from './limits.ts';
import { build, COOL, WARM } from './plan.ts';
import { reshape, SHAPES } from './shape.ts';
import type { Leg } from './workout.ts';
import { byZone, total, tough } from './workout.ts';

const plan = (i: number, steep: number | null = null, more = 0) => build(i, 0, 7, steep, more).t, effort = (t: readonly Leg[]) => t.filter(x => met(x[1], x[2]) >= 3.6), mets = (t: readonly Leg[]) => effort(t).map(x => met(x[1], x[2]));
const days = [0, 1, 3, 4, 5, 6, 8, 9, 10, 11, 13, 14, 15, 16, 18, 19];

describe('las tres formas de cada sesión', () => {
  test('cuestan lo mismo que lo previsto: los mismos minutos y casi la misma dureza', () => {
    for (const i of days) for (const steep of [null, 3, 6]) for (const { id } of SHAPES) { const t = plan(i, steep), x = reshape(t, id); expect(x.map(y => y[0]), `${i} ${id}`).toEqual(t.map(y => y[0])); expect(Math.abs(tough(x) / tough(t) - 1), `sesión ${i}, ${steep}, ${id}: ${tough(t).toFixed(0)} y ${tough(x).toFixed(0)}`).toBeLessThan(i < 15 ? .08 : .16); }   // en la de descarga, con cuestas tan iguales, un punto pesa más
  });
  test('recuperar sigue siendo recuperar, y un día duro no deja de serlo', () => { for (const i of [1, 3, 6, 8, 11, 13]) for (const { id } of SHAPES) { const t = plan(i), x = reshape(t, id); t.forEach((y, j) => { if (met(y[1], y[2]) < 3.6) expect(x[j]).toEqual(y); }); expect(byZone(x).hard, `${i} ${id}`).toBe(byZone(t).hard); } });
  test('todas acaban aflojando: el último esfuerzo es de los más suaves y nunca el más duro', () => { for (const i of days) for (const { id } of SHAPES) { const m = mets(reshape(plan(i), id)), last = m.at(-1)!; expect(last, `${i} ${id}`).toBeLessThan(Math.max(...m)); expect(last).toBeLessThanOrEqual(m.reduce((a, y) => a + y, 0) / m.length + .05); } });
  test('bajando: cada esfuerzo cuesta lo mismo o menos que el anterior', () => { for (const i of days) { const m = mets(reshape(plan(i), 'down')); for (let j = 1; j < m.length; j++) expect(m[j]! - m[j - 1]!, `${i}: ${m.map(x => x.toFixed(1)).join(' ')}`).toBeLessThan(.2); } });
  test('pirámide: lo más duro, en el medio', () => { for (const i of [1, 6, 0, 8]) { const m = mets(reshape(plan(i), 'pyramid')), top = m.indexOf(Math.max(...m)) / (m.length - 1); expect(top).toBeGreaterThan(.2); expect(top).toBeLessThan(.8); expect(m[0]!).toBeLessThan(Math.max(...m)); } });
  test('alterna: una rápida y otra empinada', () => { const t = effort(reshape(plan(6), 'mix')); for (let j = 1; j < t.length; j++) { expect(t[j]![1] > t[j - 1]![1]).toBe(j % 2 === 0); expect(t[j]![2] > t[j - 1]![2]).toBe(j % 2 === 1); } });
  test('nunca se sale de la cinta, ni de la cuesta de la semana de descarga', () => { for (let i = 0; i < 20; i++) for (const steep of [null, -3, 6]) for (const { id } of SHAPES) for (const [, k, c] of reshape(plan(i, steep), id, i >= 15 && [1, 3].includes(i % 5) ? 11 : 14)) { expect(k).toBeGreaterThanOrEqual(LIMIT.kmh[0]); expect(k).toBeLessThanOrEqual(5.5); expect(Number.isInteger(c) && c >= 0 && c <= (i >= 15 && [1, 3].includes(i % 5) ? 11 : 14)).toBe(true); } });
  test('el calentamiento, la vuelta a la calma y los minutos de más se quedan en su sitio', () => { for (const { id } of SHAPES) { const x = reshape(plan(1, null, 15), id); expect(x.slice(0, WARM.length)).toEqual(WARM); expect(x.slice(-COOL.length)).toEqual(COOL); expect(x.slice(-COOL.length - 3, -COOL.length)).toEqual([[5, 4, 1], [5, 4, 1], [5, 4, 1]]); } });
  test('un paseo suave no tiene formas', () => { for (const { id } of SHAPES) expect(reshape(plan(2), id)).toEqual(plan(2)); });
  test('la corta dura 20 minutos, con su calentamiento y su vuelta a la calma', () => { for (const i of days) { const x = build(i, 0, 7, null, -1); expect(total(x.t), `${i}`).toBe(20); expect(x.t.slice(0, 2)).toEqual(WARM); expect(x.t.slice(-2)).toEqual(COOL); expect(effort(x.t).length).toBeGreaterThan(0); expect(x.more).toBeUndefined(); } });
});
