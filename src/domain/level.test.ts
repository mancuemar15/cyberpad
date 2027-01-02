import { describe, expect, test } from 'vitest';
import { met, zoneOf } from './effort.ts';
import { LEVELS, levelOf, reach, sayLevel, shift } from './level.ts';
import { LIMIT } from './limits.ts';
import { build, COOL, WARM } from './plan.ts';
import { buildRoute, ROUTES } from './routes.ts';
import type { Leg } from './workout.ts';

const [SOFT, MID, HARD, TOP] = [0, 1, 2, 3], plan = (i: number, steep: number | null = null) => build(i, 0, 7, steep).t, top = (t: readonly Leg[], load = 1) => Math.max(...t.map(x => met(x[1], x[2], load)));
const routes = ROUTES.flatMap(g => g.stages).filter(s => s.k).map(s => buildRoute(s.id, 1, 0).t);

test('cada sesión parte del nivel de su tramo más duro', () => { expect([plan(0), plan(1), plan(4), plan(11), routes[0]!].map(t => LEVELS[levelOf(t)!])).toEqual(['Medio', 'Fuerte', 'Medio', 'A tope', 'Medio']); });
test('siempre queda margen hasta el límite de la cinta', () => { for (let i = 0; i < 20; i++) { const t = plan(i), from = levelOf(t); if (from !== null && from < LEVELS.length - 1) expect(top(shift(t, from + 1)), `${i}`).toBeGreaterThan(top(t) + .2); } });
test('un paseo suave no tiene nada que subir', () => { expect(levelOf(plan(2))).toBeNull(); expect(levelOf([[9, 2.4, 0]])).toBeNull(); });
describe('subir y bajar', () => {
  test('sube la cuesta de los tramos de esfuerzo; los suaves, el calentamiento y los tiempos no cambian', () => {
    const t = plan(0), up = shift(t, HARD); expect(up.slice(0, WARM.length)).toEqual(WARM); expect(up.slice(-COOL.length)).toEqual(COOL); expect(up.map(x => x[0])).toEqual(t.map(x => x[0]));
    expect(up.map(x => x[1])).toEqual(t.map(x => x[1])); expect(up.slice(2, 4)).toEqual([[5, 4.8, 5], [5, 4.8, 7]]); const hills = shift(plan(1), TOP); expect(hills.filter((_, j) => plan(1)[j]![2] === 2).every(x => x[2] === 2)).toBe(true); expect(Math.max(...hills.map(x => x[2]))).toBe(12);
  });
  test('baja igual, y volver al nivel de partida deja lo previsto', () => { const t = plan(3); expect(Math.max(...shift(t, MID).map(x => x[2]))).toBe(3); expect(shift(t, HARD)).toBe(t); expect(levelOf(shift(t, MID))).toBe(MID); });
  test('llega de verdad al nivel que dice, también en las rampas más duras', () => { for (const t of [...routes, plan(0), plan(4), plan(3)]) for (const to of [MID, HARD]) { const x = shift(t, to); expect(zoneOf(...(x.reduce((a, y) => met(y[1], y[2]) > met(a[1], a[2]) ? y : a).slice(1) as [number, number]))).toBe(to === HARD ? 'hard' : 'mid'); expect(Math.abs(top(x) - (to === levelOf(t) ? top(t) : to === HARD ? 6 : 5))).toBeLessThan(.35); } });
  test('la velocidad solo sube cuando la cuesta ya no da más, y baja cuando ya va en llano', () => {
    for (const t of routes) shift(t, HARD).forEach((x, j) => { if (x[1] > t[j]![1]) expect(x[2]).toBe(LIMIT.inc[1]); }); const steep = shift([[9, 2.5, 13]], HARD)[0]!; expect(steep[2]).toBe(14); expect(steep[1]).toBeGreaterThan(2.5); expect(steep[1]).toBeLessThan(3.2);
    const soft = shift([[9, 5.5, 6]], SOFT)[0]!; expect(soft[2]).toBe(0); expect(soft[1]).toBeLessThan(5.5); expect(met(soft[1], 0)).toBeLessThan(3.6);
  });
  test('nunca se sale de la cinta', () => { for (const t of [...routes, ...Array.from({ length: 20 }, (_, i) => plan(i, 6))]) if (levelOf(t) !== null) for (const to of LEVELS.keys()) for (const [, k, i] of shift(t, to)) { expect(k).toBeGreaterThanOrEqual(LIMIT.kmh[0]); expect(k).toBeLessThanOrEqual(5.5); expect(Number.isInteger(i) && i >= 0 && i <= 14).toBe(true); } });
  test('cuenta el chaleco', () => { const t = plan(0), x = shift(t, HARD, 1.1); expect(Math.abs(top(x, 1.1) - 6)).toBeLessThan(.3); expect(levelOf(plan(1), 1.1)).toBe(TOP); });
});
test('dice hasta dónde llega lo que queda', () => { const t = plan(0); expect(reach(shift(t, HARD))).toBe(7); expect(sayLevel(t, t)).toBe('Cambia la cuesta de lo que queda. Los tramos suaves siguen igual.'); expect(sayLevel(t, shift(t, HARD))).toBe('Lo que queda, hasta el 7\u00a0%. Estaba al 5\u00a0%.'); expect(sayLevel(WARM, WARM)).toBe('Ya no quedan tramos de esfuerzo.'); });
test('si también cambia la velocidad, lo dice', () => { const t = plan(6); expect(sayLevel(t, shift(t, 4))).toBe('Lo que queda, hasta 4,2\u00a0km/h y 14\u00a0%. Estaba a 4,0\u00a0km/h y 12\u00a0%.'); const top14 = [[9, 3, 14]] as const; expect(sayLevel(top14, shift(top14, TOP))).toBe('Lo que queda, hasta 3,6\u00a0km/h. Estaba a 3,0\u00a0km/h.'); });
