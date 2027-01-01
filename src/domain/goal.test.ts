import { describe, expect, test } from 'vitest';
import { GOAL, goalOf, sayGoal } from './goal.ts';

const desk = (steps: number, s = 1800, x = {}) => ({ d: 1, s, steps, desk: true, m: true, ...x });
describe('objetivo de pasos del día', () => {
  test('dice cuántos faltan y cuántos minutos son', () => { expect(goalOf(0, [])).toEqual({ done: false, left: GOAL, minutes: 120 }); expect(goalOf(6200, [])).toEqual({ done: false, left: 3800, minutes: 50 }); expect(goalOf(9990, []).minutes).toBe(5); });
  test('al llegar está cumplido, y pasarse también', () => { for (const x of [GOAL, 14000]) expect(goalOf(x, [])).toEqual({ done: true, left: 0, minutes: 0 }); });
  test('los minutos salen de tu propio ritmo al trabajar, si la cinta lo ha medido', () => { expect(goalOf(6200, [desk(3000)]).minutes).toBe(40); expect(goalOf(6200, [desk(900), desk(3000), desk(3000), desk(3000), desk(3000), desk(3000)]).minutes).toBe(40); });
  test('no se fía de un entreno, de lo previsto, de algo muy corto ni de un contador raro', () => { for (const x of [desk(3000, 1800, { desk: false }), desk(3000, 1800, { m: false }), desk(200, 120), desk(0), desk(90000)]) expect(goalOf(6200, [x]).minutes).toBe(50); });
  test('lo cuenta con palabras', () => { expect(sayGoal(6200, [])).toBe('Te faltan 3.800 pasos, unos 50 min trabajando.'); expect(sayGoal(9999, [])).toBe('Te falta 1 paso, unos 5 min trabajando.'); expect(sayGoal(10400, [])).toBe('Objetivo de pasos cumplido.'); });
});
