import { describe, expect, test } from 'vitest';
import { met } from './effort.ts';
import { buildDesk } from './desk.ts';
import { build } from './plan.ts';
import { buildRoute } from './routes.ts';
import { shaped } from './shape.ts';
import { insert, surpriseOf } from './surprise.ts';
import { total } from './workout.ts';

const START = 1_798_000_000_000, starts = Array.from({ length: 60 }, (_, n) => START + n * 61_000), plan = { off: 0, seed: 7, steep: null };
const all = (i: number, more = 0) => starts.map(start => surpriseOf({ work: shaped(i, plan, 'down', more), i, custom: false, start })).filter(x => x !== null);
describe('sorpresas a mitad de sesión', () => {
  test('solo en días duros y en rutas: nunca en los suaves, trabajando, en la descarga, en la corta ni en un reto', () => {
    for (const i of [0, 2, 4, 5, 7, 9, 16, 18]) expect(all(i), `${i}`).toHaveLength(0); for (const i of [1, 3, 6, 11, 13]) expect(all(i).length, `${i}`).toBeGreaterThan(0); expect(all(1, -1)).toHaveLength(0);
    const of = (work: ReturnType<typeof build>, custom = false) => starts.map(start => surpriseOf({ work, i: 1, custom, start })).filter(Boolean).length; expect(of(buildDesk(0, 60, 3, 0))).toBe(0); expect(of(buildRoute('r1', 1, 0))).toBe(0); expect(of(build(1, 0, 7), true)).toBe(0); expect(of(buildRoute('a1', 1, 0))).toBeGreaterThan(0);
  });
  test('no siempre: unas dos de cada tres, y siempre la misma para la misma sesión', () => { const n = all(1).length; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(50); expect(all(1)).toEqual(all(1)); });
  test('unas veces un muro y otras un esprint, un poco más duros que la sesión y dentro de la cinta', () => {
    const found = [...all(1), ...all(6), ...all(3), ...all(13)]; expect(new Set(found.map(x => x.kind))).toEqual(new Set(['wall', 'sprint']));
    for (const { kind, leg: [m, k, c] } of found) { expect(k).toBeLessThanOrEqual(5.5); expect(k).toBeGreaterThanOrEqual(2.5); expect(c).toBeLessThanOrEqual(14); expect(Number.isInteger(c)).toBe(true); expect(met(k, c)).toBeLessThan(9); if (kind === 'wall') { expect([m, c]).toEqual([2, 14]); } else expect([m, k]).toEqual([1, 5.5]); }
  });
  test('sale a media sesión y con un minuto de descanso ya hecho', () => { const w = shaped(6, plan, 'down'), found = all(6); for (const { at } of found) { expect(at / 60 / total(w.t)).toBeGreaterThan(.35); expect(at / 60 / total(w.t)).toBeLessThan(.75); let t = 0; const i = w.t.findIndex(x => (t += x[0] * 60) > at); expect(met(w.t[i]![1], w.t[i]![2])).toBeLessThan(3.6); expect(at - (t - w.t[i]![0] * 60)).toBe(60); } });
  test('lo pregunta con palabras', () => { for (const { kind, ask, text } of all(1)) { expect(ask).toBe(kind === 'wall' ? '¿Un muro?' : '¿Un esprint?'); expect(text).toMatch(kind === 'wall' ? /^2 min al 14\u00a0%, a \d,\d\u00a0km\/h$/ : /^1 min a 5,5\u00a0km\/h y \d+\u00a0%$/); } });
  test('al aceptarla se mete justo donde vas y el descanso sigue después', () => { const t = [[3, 3, 0], [4, 4, 10], [3, 3.5, 2], [4, 4, 9]] as const, x = insert(t, 480, [2, 3.7, 14]); expect(x).toEqual([[3, 3, 0], [4, 4, 10], [1, 3.5, 2], [2, 3.7, 14], [2, 3.5, 2], [4, 4, 9]]); expect(insert(t, 420, [1, 5.5, 6])).toEqual([[3, 3, 0], [4, 4, 10], [1, 5.5, 6], [3, 3.5, 2], [4, 4, 9]]); expect(total(x)).toBe(total(t) + 2); });
});
