import { describe, expect, test } from 'vitest';
import { GOAL, goalOf, sayGoal, stepsPerMinute } from './goal.ts';
import type { Session } from './saved.ts';

// Media hora a una velocidad, con los pasos que contó la cinta.
const walk = (kmh: number, steps: number, x: Partial<Session> = {}): Session => ({ d: 1, s: 1800, steps, m: true, p: [[0, kmh, 0]], ...x });
describe('pasos por minuto', () => {
  test('a más velocidad, más pasos, según lo medido en cinta', () => { expect([2, 2.4, 3.2, 4.8].map(k => Math.round(stepsPerMinute(k)))).toEqual([76, 84, 96, 113]); for (let k = 1; k < 6; k += .1) expect(stepsPerMinute(k + .1)).toBeGreaterThan(stepsPerMinute(k)); });
  test('fuera de lo medido no se inventa nada raro', () => { for (const k of [0, .3, 9]) { expect(stepsPerMinute(k)).toBeGreaterThan(40); expect(stepsPerMinute(k)).toBeLessThan(140); } });
});
describe('objetivo de pasos del día', () => {
  test('los minutos dependen de la velocidad', () => { expect([2, 2.4, 3.2, 4.8].map(k => goalOf(5000, [], k).minutes)).toEqual([70, 60, 55, 45]); });
  test('dice cuántos faltan', () => { expect(goalOf(0, [], 2.4)).toEqual({ done: false, left: GOAL, minutes: 120 }); expect(goalOf(6200, [], 2.4)).toEqual({ done: false, left: 3800, minutes: 50 }); expect(goalOf(9990, [], 2.4).minutes).toBe(5); });
  test('al llegar está cumplido, y pasarse también', () => { for (const x of [GOAL, 14000]) expect(goalOf(x, [], 2.4)).toEqual({ done: true, left: 0, minutes: 0 }); });
  test('se ajusta a tu zancada, medida a la velocidad que fuera', () => {
    const short = walk(2.4, 84 * 30 * 1.25); expect(goalOf(5000, [short], 2.4).minutes).toBe(50); expect(goalOf(5000, [short], 3.2).minutes).toBe(45);   // un 25 % más de pasos que la media, a cualquier velocidad
    expect(goalOf(5000, [walk(4.8, 113.3 * 30)], 2.4).minutes).toBe(60);   // un entreno rápido no hace creer que trabajando darás tantos pasos
  });
  test('no se fía de lo previsto, de algo muy corto, sin detalle ni de un contador raro', () => { for (const x of [walk(2.4, 4000, { m: false }), walk(2.4, 400, { s: 120 }), walk(2.4, 0), walk(2.4, 90000), { d: 1, s: 1800, steps: 4000, m: true }]) expect(goalOf(5000, [x], 2.4).minutes).toBe(60); });
  test('lo cuenta con palabras, con la velocidad', () => { expect(sayGoal(6200, [], 2.4)).toBe('Te faltan 3.800 pasos, unos 50 min a 2,4 km/h.'); expect(sayGoal(9999, [], 3.2)).toBe('Te falta 1 paso, unos 5 min a 3,2 km/h.'); expect(sayGoal(10400, [], 2.4)).toBe('Objetivo de pasos cumplido.'); });
});
