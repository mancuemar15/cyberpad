// Del ruido del GPS a tramos que la cinta puede hacer.
import { assert, test } from 'vitest';
import type { Point, Route } from './gpx.ts';
import { asGroup, isRoute, routeId, stages, toRoute } from './gpx.ts';
import { LIMIT } from './limits.ts';
import type { Slope } from './routes.ts';
import { buildRoute, PACES } from './routes.ts';
import { total } from './workout.ts';

// legs: [[km, % de pendiente]]. noise: error de la altitud en metros. Un punto cada 10 m, hacia el norte y con algo de temblor.
function points(legs: readonly Slope[], { noise = 0, start = 800 } = {}): Point[] {
  let seed = 1, lat = 42.7, ele = start; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5, out: Point[] = [[lat, -7.04, ele]];
  for (const [km, g] of legs) for (let m = 0; m < km * 1000; m += 10) { lat += 10 / 111194.9; ele += g / 10; out.push([lat, -7.04 + rnd() * noise * 4e-6, ele + rnd() * 2 * noise]); }
  return out;
}
const made = (legs: readonly Slope[], opt?: { noise: number }) => toRoute({ name: 'x', points: points(legs, opt) });
const sum = <T>(a: readonly T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0), near = (a: number, b: number, tol: number, what: string) => { assert.isOk(Math.abs(a - b) <= tol, `${what}: ${a}, se esperaba ${b}`); };
const climbed = (r: Route) => sum(stages(r).flatMap(s => s.k), x => x[0] * x[1] * 10);

test('distancia, subida y pendientes salen bien, también con el ruido del GPS', () => {
  for (const noise of [0, 3]) {
    const r = made([[2, 5], [1, -6], [1.5, 10], [2, 0]], { noise }); assert.isOk(isRoute(r));
    near(r.km, 6.5, .1, 'km'); near(r.up, 250, noise ? 30 : 8, 'subida'); near(climbed(r), 250, 30, 'subida en la cinta');
    const at = (km: number) => { let x = 0; return r.k.find(y => (x += y[0]) >= km)![1]; }; for (const [km, g] of [[1, 5], [2.5, -6], [3.7, 10], [5.5, 0]] as const) near(at(km), g, 1.5, `pendiente en el km ${km}`);
    assert.isOk(r.k.length < 25, `${r.k.length} tramos`);
  }
});
test('todo lo que se manda a la cinta está en sus límites, y la ruta entera se recorre', () => {
  for (const legs of [[[3, 25], [3, -25]], [[12, 7]], [[.4, 3]], [[40, 2], [5, 12]], [[8, 0]]] as Slope[][]) {
    const r = made(legs, { noise: 2 }), g = [asGroup('abcdef12', r)], list = g[0]!.stages; near(sum(stages(r), s => sum(s.k, x => x[0])), r.km, .02, 'km en etapas');
    list.forEach((o, i) => { near(o.from!, i ? list[i - 1]!.to! : 0, 1e-9, 'empieza donde acabó la anterior'); for (const p in PACES) { const w = buildRoute(o.id, Number(p), 0, g); assert.equal(w.id, o.id); assert.isOk(total(w.t) < 100, `${total(w.t)} min`); for (const [m, k, inc] of w.t) assert.isOk(m > 0 && k >= LIMIT.kmh[0] && k <= LIMIT.kmh[1] && Number.isInteger(inc) && inc >= 0 && inc <= LIMIT.inc[1], `${m} ${k} ${inc}`); } });
  }
});
test('las etapas se parecen entre sí y no queda ninguna ridícula', () => {
  const t = stages(made([[14, 6]])).map(s => sum(s.k, x => x[0])); assert.isOk(t.length >= 3); assert.isOk(Math.max(...t) - Math.min(...t) < .8, t.join(' '));
});
test('sin las bajadas queda solo lo que sube o es llano, y se sabe a qué km de la ruta corresponde', () => {
  const r = { ...made([[2, 8], [3, -7], [2, 0], [1, 6], [4, -5]]), skip: true }, s = stages(r); assert.isOk(isRoute(r)); near(sum(s, x => sum(x.k, y => y[0])), 5, .2, 'km'); near(climbed(r), 220, 15, 'subida'); assert.isOk(s.at(-1)!.to < 8.2, 'acaba donde deja de subir'); assert.equal(s[0]!.from, 0);
  const down = { ...made([[3, -7]]), skip: true }; assert.isOk(stages(down)[0]!.k.length > 0, 'si todo es bajada, no se queda vacía');
});
test('avisa si el archivo no sirve', () => {
  const p = points([[1, 5]]);
  assert.throws(() => toRoute({ name: 'x', points: p.map((x): Point => [x[0], x[1], NaN]) }), /no trae la altitud/); assert.throws(() => toRoute({ name: 'x', points: p.map((x): Point => [x[0], x[1], 0]) }), /no trae la altitud/);
  assert.throws(() => toRoute({ name: 'x', points: [] }), /ningún recorrido/); assert.throws(() => toRoute({ name: 'x', points: p.slice(0, 15) }), /demasiado corta/);
});
test('un pico suelto de altitud no cuenta como cuesta, y estar parado no suma distancia', () => {
  const p = points([[2, 0]]); const peak = p[100]!; p[100] = [peak[0], peak[1], peak[2] + 60]; const still = p[50]!; for (let i = 0; i < 300; i++) p.splice(50, 0, [still[0] + (i % 3) * 1e-5, still[1], still[2]]);
  const r = toRoute({ name: 'x', points: p }); near(r.km, 2, .05, 'km'); assert.isOk(r.up < 5, `${r.up} m`);
});
test('un salto sin datos no cuenta ni como distancia ni como cuesta', () => {
  const a = points([[2, 5]]), b = points([[3, 4]], { start: 200 }).map((p): Point => [p[0] + .2, p[1], p[2]]), r = toRoute({ name: 'x', points: [...a, ...b] });
  near(r.km, 5, .1, 'km'); near(r.up, 220, 12, 'subida'); assert.isOk(r.gap > 15 && r.k.every(x => x[1] > 2 && x[1] < 7), JSON.stringify(r.k)); assert.isOk(isRoute(r));
  assert.equal(made([[5, 3]]).gap, 0); const far = points([[30, 3]]).filter((_, i) => i % 200 === 0); near(toRoute({ name: 'x', points: far }).km, 30, 1, 'puntos muy separados pero regulares');
});
test('la misma ruta da el mismo identificador', () => { assert.equal(routeId(made([[2, 5]])), routeId(made([[2, 5]]))); assert.notEqual(routeId(made([[2, 5]])), routeId(made([[2, 6]]))); });
