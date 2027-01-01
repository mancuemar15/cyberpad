// Lo guardado en el aparato: compatibilidad, daños, copias y pestañas.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { browser, day, device, done, enter, entry, paste, saved, session, supabase, URL0 } from './apoyo.js';

describe('datos en el aparato', { concurrency: 3 }, () => {
  test('datos antiguos: se conservan al abrir', async () => {
    const p = await device({ i: 7, off: 1, seed: 9, kg: 75, snd: false, min: 45, log: [entry(1000)], days: { '2026-01-02': day(100, 1) }, belt: { s: 1, m: 2, n: 3, c: 4, at: 5 }, on: true, name: 'URTM051' });
    const o = await saved(p); assert.deepEqual([o.i, o.off, o.seed, o.kg, o.snd, o.min, o.log.length, o.on, o.name, o.days['2026-01-02'].km, o.belt.at], [7, 1, 9, 75, false, 45, 1, true, 'URTM051', 1, 5]);
    await done(p);
  });
  test('datos muy antiguos, sin registro por días', async () => {
    const p = await device({ i: 2, log: [entry(Date.UTC(2026, 0, 5, 12))] }); assert.equal((await saved(p)).days['2026-01-05'].s, 1800);
    await done(p);
  });
  test('dos pestañas: la segunda espera y luego carga lo último', async () => {
    const a = await device(), z = await a.context().newPage(); await z.goto(URL0); await z.waitForTimeout(1800); assert.ok(await z.evaluate(() => document.body.classList.contains('shut') && !document.querySelector('#shut').hidden));
    await session(a); await a.close(); await z.waitForTimeout(800); assert.ok(await z.evaluate(() => document.querySelector('#shut').hidden)); assert.equal((await saved(z)).log.length, 1); await z.close();
    await done(a);
  });
  test('usarla aquí: la primera cede y la segunda sigue la sesión', async () => {
    const a = await device(null, { belt: 1 }); await a.evaluate(() => { document.querySelector('#go').click(); }); await a.waitForTimeout(300); await a.evaluate(() => { window.emit(); document.querySelector('#tgo').click(); }); await a.waitForTimeout(600);
    const z = await a.context().newPage(); await z.goto(URL0); await z.waitForTimeout(1700); await z.evaluate(() => document.querySelector('#here').click()); await z.waitForTimeout(700);
    assert.ok(await z.evaluate(() => document.querySelector('#shut').hidden && !document.querySelector('#doing').hidden)); assert.ok(await a.evaluate(() => !document.querySelector('#shut').hidden && document.querySelector('#herebox').hidden));
    await z.evaluate(() => { document.querySelector('#end').click(); document.querySelector('[data-r="0"]').click(); }); await a.close(); assert.equal((await saved(z)).log.length, 1); await z.close();
    await done(a);
  });
  test('turnos rotos en el navegador: «Usarla aquí» siempre abre', async () => {
    const context = await browser.newContext({ serviceWorkers: 'block' }); await context.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: { request: () => new Promise(() => {}) } }); }); const p = await context.newPage(); await p.goto(URL0); await p.waitForTimeout(1700); assert.ok(await p.evaluate(() => !document.querySelector('#shut').hidden));
    await p.evaluate(() => document.querySelector('#here').click()); await p.waitForTimeout(1900); assert.ok(await p.evaluate(() => document.querySelector('#shut').hidden)); await session(p); assert.equal((await saved(p)).log.length, 1);
  });
  test('recarga a mitad de sesión: sigue y sin pantalla de espera', async () => {
    const p = await device(); await p.evaluate(() => { document.querySelector('#tgo').click(); document.querySelector('#skip').click(); }); await p.waitForTimeout(700); for (let i = 0; i < 5; i++) { await p.reload(); await p.waitForTimeout(100); assert.ok(await p.evaluate(() => document.querySelector('#shut').hidden && !document.querySelector('#doing').hidden)); } await p.waitForTimeout(1800); assert.ok(await p.evaluate(() => document.querySelector('#shut').hidden));
    await done(p);
  });
  test('datos dañados: se apartan y se avisa', async () => {
    const bad = '{"i":7,"log":[{"d":1}],"days":{"2026'; const p = await device(bad); assert.equal(await p.evaluate(() => localStorage.getItem('cyberpad.plan.roto')), bad); assert.ok(await p.evaluate(() => !document.querySelector('#alert').hidden && !document.querySelector('#broken').hidden));
    await done(p);
  });
  test('valores imposibles: la web abre', async () => {
    const p = await device({ i: 99, d: 50, h: -1, mix: 'x', pace: 9, min: 3, kg: '80', log: [null, 3, { d: 'x' }, entry(5)], days: { a: 1, '2026-01-01': null, '2026-01-02': { s: 'x' } }, far: 7, belt: [], run: { work: { t: [1] } } }); for (const m of ['route', 'desk', 'more', 'train']) await p.evaluate(m => document.querySelector(`[data-m=${m}]`).click(), m); const o = await saved(p); assert.deepEqual([o.i, o.log.length, o.kg], [0, 1, 0]);
    await done(p);
  });
  test('sin espacio: avisa', async () => {
    const p = await device(); assert.ok(await p.evaluate(() => { for (let n = 1 << 20; n >= 1; n = n >> 1) try { for (let i = 0; ; i++) localStorage.setItem(`z${n}_${i}`, 'x'.repeat(n)); } catch {} const k = document.querySelector('#kg'); k.value = 101; k.onchange(); return /No se han podido guardar/.test(document.querySelector('#alertmsg').textContent) && !document.querySelector('#alert').hidden; }));
    await done(p);
  });
  test('copia antigua: se suma, y repetirla no cambia nada', async () => {
    const p = await device({ i: 2, log: [entry(1000)], days: { '2026-01-02': day(100, 1) } }), t = 'copia: ' + JSON.stringify({ cyberpad: 1, i: 4, kg: 80, snd: false, log: [entry(2000)], days: { '2026-01-03': day(200, 2) } });
    assert.match(await paste(p, t), /sumada/); const o = await saved(p); assert.deepEqual([o.i, o.kg, o.snd, o.log.length, Object.keys(o.days).sort()], [4, 80, false, 2, ['2026-01-02', '2026-01-03']]); await paste(p, t); const q = await saved(p); assert.deepEqual([q.log, q.days], [o.log, o.days]);
    assert.match(await paste(p, '{"cyberpad":1,"i":3,"log":[null]}'), /faltan datos/); await paste(p, '{"n":"Mío","t":[[5,3,0]]}'); assert.equal(await p.evaluate(() => document.querySelector('#tname').textContent), 'Mío');
    await done(p);
  });
  test('copia nueva: va y vuelve, sin la clave', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 6, kg: 70, min: 60, log: [entry(1000)], days: { '2026-01-02': day(100, 1) } }, { permissions: ['clipboard-read', 'clipboard-write'] }); await enter(a, cloud); await a.evaluate(() => document.querySelector('#backup').click()); await a.waitForTimeout(100); const t = await a.evaluate(() => navigator.clipboard.readText()); assert.ok(!/@ejemplo|"R\d|"A\d/.test(t));
    const z = await cloud.device(); await paste(z, t); const o = await saved(z); assert.deepEqual([o.i, o.kg, o.min, o.log.length], [6, 70, 60, 1]); assert.match(await z.evaluate(() => document.querySelector('#hist').textContent), /1,0 km/);
    await done(a, z);
  });
  test('más de 300 sesiones: no se borra ninguna', async () => {
    const p = await device({ i: 0, log: Array.from({ length: 400 }, (_, i) => entry(i + 1)), days: {} }); await session(p); assert.equal((await saved(p)).log.length, 401);
    await done(p);
  });
  test('guarda 10 años y se sincroniza', async () => {
    const cloud = await supabase();
    const days = {}; for (let i = 0; i < 3650; i++) days[new Date(Date.UTC(2020, 0, 1) + i * 864e5).toISOString().slice(0, 10)] = day(5423.51234 + i, 4.512345678 + i, 7831); const p = await cloud.device({ i: 0, log: Array.from({ length: 5000 }, (_, i) => entry(i + 1)), days }); assert.equal(await enter(p, cloud), ''); assert.deepEqual((await saved(p)).out, { log: [], days: [], routes: [] }); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 5000);
    await done(p);
  });
});
