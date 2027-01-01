// Rutas propias desde un GPX, en la web. La conversión del archivo se prueba en src/domain/gpx.test.ts.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { toRoute } from '../src/domain/gpx.ts';
import { device, disabled, done, enter, go, isOn, rate, saved, skipAll, supabase, sync, tap, text, there, turn } from './apoyo.js';

// legs: [[km, % de pendiente]]. noise: error de la altitud en metros. Un punto cada 10 m, hacia el norte y con algo de temblor.
function points(legs, { noise = 0, start = 800 } = {}) {
  let seed = 1, lat = 42.7, ele = start; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5, out = [[lat, -7.04, ele]];
  for (const [km, g] of legs) for (let m = 0; m < km * 1000; m += 10) { lat += 10 / 111194.9; ele += g / 10; out.push([lat, -7.04 + rnd() * noise * 4e-6, ele + rnd() * 2 * noise]); }
  return out;
}
const gpx = (p, name = 'Subida de prueba') => `<?xml version="1.0"?><gpx version="1.1" creator="Wikiloc - https://www.wikiloc.com" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>Archivo</name></metadata><wpt lat="1" lon="1"><ele>9</ele><name>Fuente</name></wpt><trk><name>${name}</name><trkseg>${p.map(x => `<trkpt lat="${x[0]}" lon="${x[1]}">${x[2] === undefined ? '' : `<ele>${x[2]}</ele>`}</trkpt>`).join('')}</trkseg></trk></gpx>`;
const made = legs => toRoute({ name: 'x', points: points(legs) });

// La web no acepta otro archivo hasta que se vuelve a la lista, así que cada uno empieza de cero.
const load = async (p, body, name = 'ruta.gpx') => {
  await go(p, 'train'); await go(p, 'route'); const [pick] = await Promise.all([p.waitForEvent('filechooser'), p.getByRole('button', { name: 'Añadir GPX' }).click()]);
  await pick.setFiles({ name, mimeType: 'application/gpx+xml', buffer: Buffer.from(body) }); await p.waitForFunction(() => !['', 'Leyendo…'].includes(document.querySelector('[data-testid=gpx]').textContent)); return text(p, 'gpx');
};
const openFirst = async p => { await tap(p, '[data-testid=rutas] button'); await p.waitForTimeout(50); }, MORE = '[aria-label="Subir esfuerzo"]', LESS = '[aria-label="Bajar esfuerzo"]';
describe('rutas propias en la web', { concurrency: 3 }, () => {
  test('el ajuste de esfuerzo cambia las cuestas, tiene tope, se recuerda y llega al otro aparato', async () => {
    const cloud = await supabase(), a = await cloud.device(), z = await cloud.device(); await enter(a, cloud); await go(a, 'route'); await openFirst(a);
    const effort = () => text(a, '[role=group][aria-label=esfuerzo] output'); assert.equal(await effort(), 'Normal'); assert.match(await text(a, 'ritmo'), /no podrías cantar/); const min = async () => Number(await text(a, '[data-testid=previsto] dd')), usual = await min();
    await tap(a, MORE); assert.equal(await effort(), 'Un poco más duro'); assert.ok(await min() < usual); for (let i = 0; i < 6; i++) await tap(a, MORE); assert.equal(await effort(), 'Mucho más duro'); assert.equal(await disabled(a, MORE), true);
    for (let i = 0; i < 9; i++) await tap(a, LESS); assert.equal(await effort(), 'Más suave'); assert.ok(await min() > usual);
    await sync(a); await enter(z, cloud); assert.equal((await saved(z)).eff, -2); assert.deepEqual(await cloud.rows("select valor from cyberpad.ajustes where clave = 'esfuerzo' and usuario = $1"), [{ valor: -2 }]); await done(a, z);
  });
  test('al trabajar y en el plan no sale el ajuste de esfuerzo', async () => { const p = await device(); for (const m of ['train', 'desk', 'data', 'more']) { await go(p, m); assert.equal(await there(p, MORE), false, m); } await done(p); });
  test('añadir, ver el perfil, hacerla y que quede como hecha', async () => {
    const p = await device(); assert.match(await load(p, gpx(points([[6, 8], [6, -5]]), 'Pico &amp; &lt;b&gt;Alto&lt;/b&gt;')), /Añadida: Pico & <b>Alto<\/b>, 12,0 km y 4\d\d m de subida, en 4 etapas/);
    assert.match(await text(p, '[data-testid=rutas] button'), /^Pico & <b>Alto<\/b>12,0 km/); await load(p, gpx(points([[6, 8], [6, -5]]), 'Otra vez')); assert.equal(Object.keys((await saved(p)).routes).length, 1, 'no se duplica');
    await openFirst(p); const stages = () => p.evaluate(() => document.querySelectorAll('[role=radiogroup][aria-label=Etapa] [role=radio]').length);
    assert.ok(await there(p, 'mapa')); assert.match(await p.evaluate(() => document.querySelector('main').textContent), /Entre 8\d\d y 1\.2\d\d\sm de altitud/); assert.match(await text(p, 'etapa'), /^Etapa 1\. Del km 0,0/); assert.equal(await stages(), 4); assert.match(await text(p, 'etapa'), /Las bajadas van en llano/);
    const drawn = await p.evaluate(() => [...document.querySelectorAll('[data-testid=perfil] path, [data-testid=mapa] polyline')].map(x => [x.getAttribute('d') ?? x.getAttribute('points'), !!x.dataset.zone])); assert.ok(drawn.every(x => x[0].length > 10 && !/NaN|undefined/.test(x[0]))); assert.ok(drawn.some(x => x[1]) && drawn.some(x => !x[1]), 'solo se resalta la etapa');
    await turn(p, 'bajadas'); await p.waitForTimeout(50); assert.equal(await isOn(p, 'bajadas'), false); assert.equal(await stages(), 3); assert.match(await text(p, 'etapa'), /Las bajadas están quitadas/); await turn(p, 'bajadas'); await p.waitForTimeout(50); assert.equal(await stages(), 4);
    await tap(p, 'empezar'); await p.waitForTimeout(50); assert.equal(await there(p, 'mapa'), false); await skipAll(p); await rate(p, '0'); const [log] = (await saved(p)).log; assert.match(log.id, /^[a-z0-9]+-1$/); assert.match(log.n, /etapa 1 de 4$/); await go(p, 'route'); assert.ok(await p.$('[aria-label="0 de 4 etapas hechas"]'), 'con menos de la mitad no cuenta como hecha'); await done(p);
  });
  test('una ruta de las que trae la web no enseña el perfil propio', async () => { const p = await device(); await go(p, 'route'); await openFirst(p); assert.ok(await there(p, 'perfil')); assert.equal(await there(p, 'mapa'), false); assert.equal(await there(p, 'quitar-ruta'), false); await done(p); });
  test('archivos que no valen: lo explica y no guarda nada', async () => {
    const p = await device();
    assert.match(await load(p, 'hola'), /no es un GPX/); assert.match(await load(p, '<kml xmlns="http://www.opengis.net/kml/2.2"/>'), /no es un GPX/); assert.match(await load(p, gpx(points([[1, 5]]).map(x => x.slice(0, 2)))), /no trae la altitud/); assert.match(await load(p, gpx([])), /ningún recorrido/);
    assert.deepEqual((await saved(p)).routes, {}); await done(p);
  });
  test('aparece en el otro aparato, y al quitarla se quita en los dos', async () => {
    const cloud = await supabase(), a = await cloud.device(), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud);
    await load(a, gpx(points([[6, 8]]), 'Compartida')); await sync(a); await sync(z); assert.deepEqual((await saved(z)).routes, (await saved(a)).routes); assert.deepEqual((await saved(a)).out.routes, []);
    const [row] = await cloud.rows('select nombre, km, subida_m from cyberpad.rutas where usuario = $1'); assert.equal(row.nombre, 'Compartida'); assert.ok(Math.abs(row.km - 6) < .1 && Math.abs(row.subida_m - 480) < 15);
    await go(z, 'route'); await openFirst(z); await tap(z, 'quitar-ruta'); await z.waitForTimeout(50); assert.equal(Object.values((await saved(z)).routes)[0].v !== null, true, 'el primer toque solo avisa'); await tap(z, 'quitar-ruta'); await sync(z); await sync(a);
    for (const p of [a, z]) { await go(p, 'route'); assert.ok(!(await text(p, 'rutas')).includes('Compartida')); } assert.deepEqual(await cloud.rows('select datos from cyberpad.rutas where usuario = $1'), [{ datos: null }]); await done(a, z);
  });
  test('sin la tabla de rutas en la base de datos, la ruta espera y no se pierde', async () => {
    const cloud = await supabase(), p = await cloud.device(), real = cloud.handle; await enter(p, cloud); cloud.hide = true; await load(p, gpx(points([[3, 8]]))); await sync(p);
    assert.equal((await saved(p)).out.routes.length, 1); cloud.hide = false; await sync(p); assert.deepEqual((await saved(p)).out.routes, []); assert.equal(cloud.handle, real); await done(p);
  });
  test('una ruta guardada con datos imposibles no rompe la web', async () => {
    const r = made([[2, 5]]), p = await device({ i: 0, log: [], days: {}, r: 'zzzzzzzz-9', routes: { aaaaaaaa: { at: 1, v: { ...r, k: [[0, 5]] } }, bbbbbbbb: { at: 2, v: { ...r, alt: [1] } }, cccccccc: 5, dddddddd: { at: 3, v: r } } });
    await go(p, 'route'); assert.deepEqual(Object.keys((await saved(p)).routes), ['dddddddd']); await done(p);
  });
});
