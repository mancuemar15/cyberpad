// Lógica de los entrenos, sin navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMIT } from '../js/base.js';
import { build, buildDesk, buildRoute, DESK, GRADES, kcalMin, MINUTES, PACES, parse, ROUTES, SHAPES, total } from '../js/plan.js';

const inside = (t, name) => { for (const [m, k, i] of t) assert.ok(m > 0 && k >= LIMIT.kmh[0] && k <= LIMIT.kmh[1] && i >= LIMIT.inc[0] && i <= LIMIT.inc[1] && Number.isInteger(i), `${name}: ${m} min, ${k} km/h, ${i} %`); };

test('ninguna sesión, ruta ni modo de trabajo se sale de los límites de la cinta', () => {
  for (const off of [-3, 0, 2]) {
    for (let i = 0; i < 20; i++) for (const seed of [1, 7, 999]) inside(build(i, off, seed).t, `plan ${i}`);
    for (const r of ROUTES.flatMap(g => g[1])) for (const pace in PACES) inside(buildRoute(r.id, Number(pace), off).t, r.id);
  }
  for (const d in DESK) for (const m of MINUTES) for (const g in GRADES) for (const s in SHAPES) { const w = buildDesk(Number(d), m, Number(g), Number(s)); inside(w.t, w.n); assert.ok(Math.abs(total(w.t) - m) < .01, `${m} min`); }
});
test('un entreno pegado se recorta a los límites y se rechaza si no se entiende', () => {
  const o = parse('Aquí va: {"n":"Mío","t":[[5,99,99],[0.1,0.2,3.4]]} ¡ánimo!');
  assert.deepEqual([o.n, o.t], ['Mío', [[5, 6, 14], [.5, 1, 3]]]);
  for (const x of ['hola', '{"n":"x"}', '{"t":[]}', '{"t":[[1,2]]}', '{"t":[[1,-2,3]]}', '{"t":[["a",2,3]]}', `{"t":${JSON.stringify(Array(81).fill([1, 3, 0]))}}`, '{"t":[[60,3,0],[60,3,0],[1,3,0]]}']) assert.throws(() => parse(x), undefined, x);
});
test('calorías de una caminata conocida', () => { assert.ok(Math.abs(kcalMin(4.8, 0, 70) - 4.03) < .05); });
