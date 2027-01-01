// Rutas desde un GPX: del ruido del GPS a tramos que la cinta puede hacer.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { LIMIT } from '../js/base.js';
import { asGroup, isRoute, routeId, stages, toRoute } from '../js/gpx.js';
import { buildRoute, PACES, total } from '../js/plan.js';
import { device, done, enter, hidden, rate, saved, supabase, sync, tap, text } from './apoyo.js';

// legs: [[km, % de pendiente]]. noise: error de la altitud en metros. Un punto cada 10 m, hacia el norte y con algo de temblor.
function points(legs, { noise = 0, start = 800 } = {}) {
  let seed = 1, lat = 42.7, ele = start; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5, out = [[lat, -7.04, ele]];
  for (const [km, g] of legs) for (let m = 0; m < km * 1000; m += 10) { lat += 10 / 111194.9; ele += g / 10; out.push([lat, -7.04 + rnd() * noise * 4e-6, ele + rnd() * 2 * noise]); }
  return out;
}
const gpx = (p, name = 'Subida de prueba') => `<?xml version="1.0"?><gpx version="1.1" creator="Wikiloc - https://www.wikiloc.com" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>Archivo</name></metadata><wpt lat="1" lon="1"><ele>9</ele><name>Fuente</name></wpt><trk><name>${name}</name><trkseg>${p.map(x => `<trkpt lat="${x[0]}" lon="${x[1]}">${x[2] === undefined ? '' : `<ele>${x[2]}</ele>`}</trkpt>`).join('')}</trkseg></trk></gpx>`;
const made = (legs, opt) => toRoute({ name: 'x', points: points(legs, opt) });
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a}, se esperaba ${b}`);
const climbed = r => sum(stages(r).flatMap(s => s.k), x => x[0] * x[1] * 10);

test('distancia, subida y pendientes salen bien, también con el ruido del GPS', () => {
  for (const noise of [0, 3]) {
    const r = made([[2, 5], [1, -6], [1.5, 10], [2, 0]], { noise }); assert.ok(isRoute(r));
    near(r.km, 6.5, .1, 'km'); near(r.up, 250, noise ? 30 : 8, 'subida'); near(climbed(r), 250, 30, 'subida en la cinta');
    const at = km => { let x = 0; return r.k.find(y => (x += y[0]) >= km)[1]; }; for (const [km, g] of [[1, 5], [2.5, -6], [3.7, 10], [5.5, 0]]) near(at(km), g, 1.5, `pendiente en el km ${km}`);
    assert.ok(r.k.length < 25, `${r.k.length} tramos`);
  }
});
test('todo lo que se manda a la cinta está en sus límites, y la ruta entera se recorre', () => {
  for (const legs of [[[3, 25], [3, -25]], [[12, 7]], [[.4, 3]], [[40, 2], [5, 12]], [[8, 0]]]) {
    const r = made(legs, { noise: 2 }), g = [asGroup('abcdef12', r)], list = g[0][1]; near(sum(stages(r), s => sum(s.k, x => x[0])), r.km, .02, 'km en etapas');
    list.forEach((o, i) => { near(o.from, i ? list[i - 1].to : 0, 1e-9, 'empieza donde acabó la anterior'); for (const p in PACES) { const w = buildRoute(o.id, Number(p), 0, g); assert.equal(w.id, o.id); assert.ok(total(w.t) < 100, `${total(w.t)} min`); for (const [m, k, inc] of w.t) assert.ok(m > 0 && k >= LIMIT.kmh[0] && k <= LIMIT.kmh[1] && Number.isInteger(inc) && inc >= 0 && inc <= LIMIT.inc[1], `${m} ${k} ${inc}`); } });
  }
});
test('las etapas se parecen entre sí y no queda ninguna ridícula', () => {
  const t = stages(made([[14, 6]])).map(s => sum(s.k, x => x[0])); assert.ok(t.length >= 3); assert.ok(Math.max(...t) - Math.min(...t) < .8, t.join(' '));
});
test('sin las bajadas queda solo lo que sube o es llano, y se sabe a qué km de la ruta corresponde', () => {
  const r = { ...made([[2, 8], [3, -7], [2, 0], [1, 6], [4, -5]]), skip: true }, s = stages(r); assert.ok(isRoute(r)); near(sum(s, x => sum(x.k, y => y[0])), 5, .2, 'km'); near(climbed(r), 220, 15, 'subida'); assert.ok(s.at(-1).to < 8.2, 'acaba donde deja de subir'); assert.equal(s[0].from, 0);
  const down = { ...made([[3, -7]]), skip: true }; assert.ok(stages(down)[0].k.length > 0, 'si todo es bajada, no se queda vacía');
});
test('avisa si el archivo no sirve', () => {
  const p = points([[1, 5]]);
  assert.throws(() => toRoute({ name: 'x', points: p.map(x => [x[0], x[1], NaN]) }), /no trae la altitud/); assert.throws(() => toRoute({ name: 'x', points: p.map(x => [x[0], x[1], 0]) }), /no trae la altitud/);
  assert.throws(() => toRoute({ name: 'x', points: [] }), /ningún recorrido/); assert.throws(() => toRoute({ name: 'x', points: p.slice(0, 15) }), /demasiado corta/);
});
test('un pico suelto de altitud no cuenta como cuesta, y estar parado no suma distancia', () => {
  const p = points([[2, 0]]); p[100][2] += 60; const still = p[50]; for (let i = 0; i < 300; i++) p.splice(50, 0, [still[0] + (i % 3) * 1e-5, still[1], still[2]]);
  const r = toRoute({ name: 'x', points: p }); near(r.km, 2, .05, 'km'); assert.ok(r.up < 5, `${r.up} m`);
});
test('un salto sin datos no cuenta ni como distancia ni como cuesta', () => {
  const a = points([[2, 5]]), b = points([[3, 4]], { start: 200 }).map(p => [p[0] + .2, p[1], p[2]]), r = toRoute({ name: 'x', points: [...a, ...b] });
  near(r.km, 5, .1, 'km'); near(r.up, 220, 12, 'subida'); assert.ok(r.gap > 15 && r.k.every(x => x[1] > 2 && x[1] < 7), JSON.stringify(r.k)); assert.ok(isRoute(r));
  assert.equal(made([[5, 3]]).gap, 0); const far = points([[30, 3]]).filter((_, i) => i % 200 === 0); near(toRoute({ name: 'x', points: far }).km, 30, 1, 'puntos muy separados pero regulares');
});
test('la misma ruta da el mismo identificador', () => { assert.equal(routeId(made([[2, 5]])), routeId(made([[2, 5]]))); assert.notEqual(routeId(made([[2, 5]])), routeId(made([[2, 6]]))); });

const load = async (p, body, name = 'ruta.gpx') => { await p.evaluate(() => { document.querySelector('#gpxmsg').textContent = ''; }); await p.setInputFiles('#gpx', { name, mimeType: 'application/gpx+xml', buffer: Buffer.from(body) }); await p.waitForFunction(() => !['', 'Leyendo…'].includes(document.querySelector('#gpxmsg').textContent)); return text(p, '#gpxmsg'); };
describe('rutas propias en la web', { concurrency: 3 }, () => {
  test('el ajuste de esfuerzo cambia las cuestas, tiene tope, se recuerda y llega al otro aparato', async () => {
    const cloud = await supabase(), a = await cloud.device(), z = await cloud.device(); await enter(a, cloud); await tap(a, '[data-m=route]'); await tap(a, '#routes button');
    assert.equal(await hidden(a, '#effbox'), false); assert.equal(await text(a, '#effn'), 'Normal'); assert.match(await text(a, '#efft'), /no podrías cantar/); const min = async () => Number((await text(a, '#tmeta')).match(/^\d+/)[0]), usual = await min();
    await tap(a, '#effup'); assert.equal(await text(a, '#effn'), '+0,5 MET'); assert.ok(await min() < usual); for (let i = 0; i < 6; i++) await tap(a, '#effup'); assert.equal(await text(a, '#effn'), '+2,0 MET'); assert.equal(await a.evaluate(() => document.querySelector('#effup').disabled), true);
    for (let i = 0; i < 9; i++) await tap(a, '#effdn'); assert.equal(await text(a, '#effn'), '−1,0 MET'); assert.ok(await min() > usual);
    await sync(a); await enter(z, cloud); assert.equal((await saved(z)).eff, -2); assert.deepEqual(await cloud.rows("select valor from cyberpad.ajustes where clave = 'esfuerzo' and usuario = $1"), [{ valor: -2 }]); await done(a, z);
  });
  test('al trabajar y en el plan no sale el ajuste de esfuerzo', async () => { const p = await device(); for (const m of ['train', 'desk', 'more']) { await tap(p, `[data-m=${m}]`); assert.equal(await hidden(p, '#effbox'), true, m); } await done(p); });
  test('añadir, ver el perfil, hacerla y que quede como hecha', async () => {
    const p = await device(); await tap(p, '[data-m=route]'); assert.match(await load(p, gpx(points([[6, 8], [6, -5]]), 'Pico &amp; &lt;b&gt;Alto&lt;/b&gt;')), /Añadida: Pico & <b>Alto<\/b>, 12,0 km y 4\d\d m de subida, en 4 etapas/);
    assert.match(await text(p, '#routes h3'), /^Pico & <b>Alto<\/b>, 12,0 km$/); await load(p, gpx(points([[6, 8], [6, -5]]), 'Otra vez')); assert.equal(Object.keys((await saved(p)).routes).length, 1, 'no se duplica');
    await tap(p, '#routes button'); assert.equal(await hidden(p, '#own'), false); assert.match(await text(p, '#altmsg'), /entre 8\d\d y 1\.2\d\d m de altitud/); assert.match(await text(p, '#tname'), /etapa 1 de 4$/); assert.match(await text(p, '#why'), /Las bajadas van en llano/);
    for (const s of ['#altall', '#altnow']) assert.ok((await p.getAttribute(s, 'd')).length > 50 && !/NaN|undefined/.test(await p.getAttribute(s, 'd'))); assert.ok(!/NaN/.test(await p.getAttribute('#mapnow', 'points')));
    await tap(p, '#skipdown'); assert.match(await text(p, '#skipdown'), /quitadas/); assert.match(await text(p, '#tname'), /etapa 1 de 3$/); assert.match(await text(p, '#why'), /Las bajadas están quitadas/); await tap(p, '#skipdown'); assert.match(await text(p, '#tname'), /etapa 1 de 4$/);
    await tap(p, '#tgo'); assert.equal(await hidden(p, '#own'), true); await p.evaluate(() => { const k = 'cyberpad.plan'; for (let i = 0; i < 90 && document.querySelector('#rate').hidden; i++) document.querySelector('#skip').click(); }); await rate(p, '0'); assert.match((await saved(p)).log[0].id, /^[a-z0-9]+-1$/); await done(p);
  });
  test('una ruta de las que trae la web no enseña el perfil propio', async () => { const p = await device(); await tap(p, '[data-m=route]'); await tap(p, '#routes button'); assert.equal(await hidden(p, '#own'), true); await done(p); });
  test('archivos que no valen: lo explica y no guarda nada', async () => {
    const p = await device(); await tap(p, '[data-m=route]');
    assert.match(await load(p, 'hola'), /no es un GPX/); assert.match(await load(p, '<kml xmlns="http://www.opengis.net/kml/2.2"/>'), /no es un GPX/); assert.match(await load(p, gpx(points([[1, 5]]).map(x => x.slice(0, 2)))), /no trae la altitud/); assert.match(await load(p, gpx([])), /ningún recorrido/);
    assert.deepEqual((await saved(p)).routes, {}); await done(p);
  });
  test('aparece en el otro aparato, y al quitarla se quita en los dos', async () => {
    const cloud = await supabase(), a = await cloud.device(), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud);
    await tap(a, '[data-m=route]'); await load(a, gpx(points([[6, 8]]), 'Compartida')); await sync(a); await sync(z); assert.deepEqual((await saved(z)).routes, (await saved(a)).routes); assert.deepEqual((await saved(a)).out.routes, []);
    const [row] = await cloud.rows('select nombre, km, subida_m from cyberpad.rutas where usuario = $1'); assert.equal(row.nombre, 'Compartida'); assert.ok(Math.abs(row.km - 6) < .1 && Math.abs(row.subida_m - 480) < 15);
    await tap(z, '[data-m=route]'); await tap(z, '#routes button'); await tap(z, '#delroute'); assert.equal(Object.values((await saved(z)).routes)[0].v !== null, true, 'el primer toque solo avisa'); await tap(z, '#delroute'); await sync(z); await sync(a);
    for (const p of [a, z]) assert.ok(!(await text(p, '#routes')).includes('Compartida')); assert.deepEqual(await cloud.rows('select datos from cyberpad.rutas where usuario = $1'), [{ datos: null }]); await done(a, z);
  });
  test('sin la tabla de rutas en la base de datos, la ruta espera y no se pierde', async () => {
    const cloud = await supabase(), p = await cloud.device(), real = cloud.handle; await enter(p, cloud); cloud.hide = true; await tap(p, '[data-m=route]'); await load(p, gpx(points([[3, 8]]))); await sync(p);
    assert.equal((await saved(p)).out.routes.length, 1); cloud.hide = false; await sync(p); assert.deepEqual((await saved(p)).out.routes, []); assert.equal(cloud.handle, real); await done(p);
  });
  test('una ruta guardada con datos imposibles no rompe la web', async () => {
    const r = made([[2, 5]]), p = await device({ i: 0, log: [], days: {}, r: 'zzzzzzzz-9', routes: { aaaaaaaa: { at: 1, v: { ...r, k: [[0, 5]] } }, bbbbbbbb: { at: 2, v: { ...r, alt: [1] } }, cccccccc: 5, dddddddd: { at: 3, v: r } } });
    await tap(p, '[data-m=route]'); assert.deepEqual(Object.keys((await saved(p)).routes), ['dddddddd']); await done(p);
  });
});
