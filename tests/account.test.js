// Cuenta y base de datos, desde la web.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { alertOf, beat, day, device, done, enter, entry, finished, idle, KEY, PASSWORD, rate, saved, session, supabase, sync, URL0 } from './apoyo.js';

describe('cuenta y base de datos', { concurrency: 3 }, () => {
  test('móvil con historial y ordenador nuevo: se igualan', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 7, off: 1, seed: 7, kg: 75, log: [entry(1000), entry(2000)], days: { '2026-01-02': day(1000, 1, 50) } }), z = await cloud.device();
    assert.equal(await enter(a, cloud), ''); assert.equal(await enter(z, cloud), ''); const o = await saved(z); assert.deepEqual([o.i, o.off, o.kg, o.log], [7, 1, 75, [entry(1000), entry(2000)]]);
    assert.match(await z.evaluate(() => document.querySelector('#clouddev').textContent), /\(este\)/); await sync(a); const r = (await saved(a)).rev; await sync(z); await sync(a); assert.equal(cloud.last.cambios.sesiones.length, 0, 'lo ya subido no se repite'); assert.deepEqual(cloud.last.cambios.dias, {}); assert.equal((await saved(a)).rev, r);
    const [x] = await cloud.rows('select count(*)::int as n, sum(segundos)::int as s from cyberpad.sesiones where usuario = $1'); assert.deepEqual(x, { n: 2, s: 3600 });
    await done(a, z);
  });
  test('terminar en uno avanza el plan en el otro, sin pulsar nada', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 3, kg: 70, log: [entry(1000)], days: {}, run: finished() }), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud); assert.match(await z.evaluate(() => document.querySelector('#kick').textContent), /sesión 4 de 5/);
    await rate(a, '0'); await z.reload(); await z.waitForTimeout(200); await idle(z); assert.match(await z.evaluate(() => document.querySelector('#kick').textContent), /sesión 5 de 5/);
    await done(a, z);
  });
  test('sesiones en los dos sin conexión: ninguna se pierde', async () => {
    const cloud = await supabase();
    const s = { i: 3, kg: 70, log: [entry(1000)], days: {} }, a = await cloud.device({ ...s, run: finished() }), z = await cloud.device({ ...s, run: finished() }); await enter(a, cloud); await enter(z, cloud);
    cloud.mode = 'off'; await rate(a, '0'); await rate(z, '1'); assert.match(await a.evaluate(() => document.querySelector('#cloudmsg').textContent), /Sin conexión/); assert.ok(await a.evaluate(() => document.querySelector('#alert').hidden));
    cloud.mode = ''; await sync(a); await sync(z); await sync(a);
    const x = await saved(a), y = await saved(z); assert.equal(x.log.length, 3); assert.deepEqual(x.log, y.log); assert.deepEqual([x.i, y.i, x.off, y.off], [4, 4, 1, 1]);
    await done(a, z);
  });
  test('mismo día en dos aparatos: se suma', async () => {
    const cloud = await supabase();
    const k = await (await cloud.device()).evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); });
    const a = await cloud.device({ i: 0, log: [], days: { [k]: day(600, 1, 100) } }), z = await cloud.device({ i: 0, log: [], days: { [k]: day(1200, 2, 200) } }); await enter(a, cloud); await enter(z, cloud); await sync(a);
    for (const p of [a, z]) assert.deepEqual(await p.evaluate(() => ['ds', 'dk', 'dm'].map(x => document.getElementById(x).textContent)), ['300', '3,00', '30']);
    await done(a, z);
  });
  test('copia pasada a mano antes de entrar: no cuenta doble', async () => {
    const cloud = await supabase();
    const s = { i: 1, log: [entry(1000)], days: { '2026-01-02': day(3600, 5, 100) } }, a = await cloud.device(s), z = await cloud.device(s); await enter(a, cloud); await enter(z, cloud); await sync(a);
    assert.match(await a.evaluate(() => document.querySelector('#hist').textContent), /5,0 km, 60 min/); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 1);
    await done(a, z);
  });
  test('dos suben a la vez', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 1, log: [entry(1000)], days: {} }), z = await cloud.device({ i: 1, log: [entry(3000)], days: {} }); await Promise.all([enter(a, cloud), enter(z, cloud)]); await Promise.all([session(a), session(z)]); await sync(a); await sync(z); await sync(a);
    assert.equal((await saved(a)).log.length, 4); assert.deepEqual((await saved(a)).log, (await saved(z)).log);
    await done(a, z);
  });
  test('dos sesiones guardadas en el mismo milisegundo en dos aparatos: se conservan las dos', async () => {
    const cloud = await supabase(), s = x => ({ i: 1, log: [entry(5000, x)], days: {} }), a = await cloud.device(s({ by: 'movil001', n: 'Móvil' })), z = await cloud.device(s({ by: 'orden001', n: 'Ordenador' }));
    await enter(a, cloud); await enter(z, cloud); await sync(a); await sync(z);
    for (const p of [a, z]) assert.deepEqual((await saved(p)).log.map(x => x.n).sort(), ['Móvil', 'Ordenador']); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 2);
    await done(a, z);
  });
  test('respuesta perdida: lo repite sin duplicar', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 1, log: [entry(1000)], days: { '2026-01-02': day(100, 1) } }); cloud.mode = 'perdida'; assert.match(await enter(a, cloud), /Sin conexión/); cloud.mode = ''; await sync(a); const o = await saved(a); assert.deepEqual([o.out, o.log.length], [{ log: [], days: [], routes: [] }, 1]); assert.deepEqual(await cloud.rows('select segundos from cyberpad.dias where usuario = $1'), [{ segundos: 100 }]);
    await done(a);
  });
  test('sesión terminada durante una subida: también llega', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 1, log: [], days: {}, run: finished() }); await enter(a, cloud); cloud.before = async () => { await a.evaluate(() => document.querySelector('[data-r="1"]').click()); }; await sync(a); await a.waitForTimeout(1300); await idle(a); assert.equal((await cloud.rows('select nombre, como_fue from cyberpad.sesiones where usuario = $1'))[0].como_fue, 1); assert.deepEqual((await saved(a)).out.log, []);
    await done(a);
  });
  test('la cinta pasa del móvil al ordenador en marcha: sin contar doble', async () => {
    const cloud = await supabase();
    const a = await cloud.device(null, { belt: 1 }), z = await cloud.device(null, { belt: 1 }); await enter(a, cloud); await enter(z, cloud);
    const go = p => p.evaluate(() => document.querySelector('#go').click()), beat = (p, o) => p.evaluate(o => { Object.assign(window.belt, o); window.emit(); }, o);
    await go(a); await a.waitForTimeout(300); await beat(a, { kmh: 3, s: 10, m: 8, n: 15 }); await beat(a, { s: 600, m: 500, n: 900 }); await go(a); await a.waitForTimeout(300); await idle(a);
    await go(z); await z.waitForTimeout(400); await beat(z, { kmh: 3, s: 700, m: 580, n: 1050 }); await go(z); await z.waitForTimeout(300); await idle(z); await sync(a);
    for (const p of [a, z]) assert.deepEqual(await p.evaluate(() => ['ds', 'dk', 'dm'].map(x => document.getElementById(x).textContent)), ['1.050', '0,58', '11']);
    await done(a, z);
  });
  test('sesión sin cinta descartada o guardada: la base de datos cuadra', async () => {
    const cloud = await supabase();
    const a = await cloud.device(); await enter(a, cloud); await a.evaluate(() => document.querySelector('#tgo').click()); await a.waitForTimeout(1500); await sync(a); const sum = async () => Number((await cloud.rows('select coalesce(sum(segundos), 0) as s from cyberpad.dias where usuario = $1'))[0].s); assert.ok(await sum() < .01);
    await a.evaluate(() => { document.querySelector('#end').click(); document.querySelector('[data-r="x"]').click(); }); await a.waitForTimeout(100); await idle(a); assert.ok(await sum() < .01); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 0);
    await a.evaluate(() => document.querySelector('#tgo').click()); await a.waitForTimeout(1500); await a.evaluate(() => document.querySelector('#end').click()); await sync(a); assert.ok(await sum() < .01); await a.evaluate(() => document.querySelector('[data-r="0"]').click()); await a.waitForTimeout(100); await idle(a); assert.ok(await sum() > 1);
    await done(a);
  });
  test('peso y preferencias: vale el último cambio', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 5, kg: 75, log: [entry(1000)], days: {} }), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud);
    await z.evaluate(() => { const k = document.querySelector('#kg'); k.value = 74; k.onchange(); document.querySelector('#snd').click(); }); await sync(z); await sync(a); const o = await saved(a); assert.deepEqual([o.kg, o.snd], [74, false]); assert.equal(await a.evaluate(() => document.querySelector('#kg').value), '74'); assert.match(await a.evaluate(() => document.querySelector('#snd').textContent), /no/);
    await done(a, z);
  });
  test('otro aparato no activa los cambios automáticos a mitad de sesión', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 0, auto: false, log: [], days: {} }), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud); await a.evaluate(() => document.querySelector('#tgo').click()); await z.evaluate(() => document.querySelector('#auto').click()); await sync(z); await sync(a); assert.equal((await saved(a)).auto, false);
    await a.evaluate(() => { document.querySelector('#end').click(); document.querySelector('[data-r="x"]').click(); }); await sync(a); assert.equal((await saved(a)).auto, true, 'al terminar sí');
    await done(a, z);
  });
  test('entrar: errores claros, y la contraseña no se guarda', async () => {
    const cloud = await supabase();
    const p = await cloud.device(); assert.ok(await p.evaluate(() => !document.querySelector('#guest').hidden)); assert.match(await enter(p, cloud, 'mala'), /no son correctos/); cloud.mode = 'off'; assert.match(await enter(p, cloud), /Sin conexión/); cloud.mode = '540'; assert.match(await enter(p, cloud), /en pausa/); cloud.mode = '404'; assert.match(await enter(p, cloud), /Falta preparar/); assert.match(await alertOf(p), /no se están guardando/);
    cloud.mode = ''; await sync(p); assert.equal(await alertOf(p), ''); const all = await p.evaluate(() => JSON.stringify({ ...localStorage })); assert.ok(!all.includes(PASSWORD)); assert.ok(await p.evaluate(() => document.querySelector('#enter').hidden && document.querySelector('#guest').hidden && !document.querySelector('#pass').value));
    await p.reload(); await p.waitForTimeout(300); assert.match(await p.evaluate(() => document.querySelector('#cloudwho').textContent), /Has entrado como u.*Guardado en la base de datos hace un momento/);
    await done(p);
  });
  test('pase caducado: se renueva solo, también si lo rechaza el servidor', async () => {
    const cloud = await supabase();
    const p = await cloud.device(); cloud.life = 30; await enter(p, cloud); const n = cloud.passes; await sync(p); assert.ok(cloud.passes > n); cloud.life = 3600; await sync(p); cloud.access.clear(); assert.equal(await sync(p), '');
    await done(p);
  });
  test('cuenta cerrada desde fuera: avisa, no pierde nada y al volver sube lo pendiente', async () => {
    const cloud = await supabase();
    const p = await cloud.device({ i: 1, log: [entry(1000)], days: {} }); await enter(p, cloud); cloud.access.clear(); cloud.refresh.clear(); await session(p); assert.match(await alertOf(p), /Vuelve a entrar/); assert.ok(await p.evaluate(() => !document.querySelector('#enter').hidden)); assert.equal((await saved(p)).log.length, 2); await enter(p, cloud); assert.equal(await alertOf(p), ''); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 2);
    await done(p);
  });
  test('salir: borra la copia local solo si está todo subido', async () => {
    const cloud = await supabase();
    const p = await cloud.device({ i: 4, kg: 75, log: [entry(1000)], days: {} }); await enter(p, cloud); cloud.mode = 'off'; await session(p); await p.evaluate(() => document.querySelector('#leave').click()); await p.waitForTimeout(150); await idle(p); assert.match(await p.evaluate(() => document.querySelector('#cloudmsg').textContent), /Sigues dentro/); assert.equal((await saved(p)).log.length, 2);
    cloud.mode = ''; await Promise.all([p.waitForNavigation(), p.evaluate(() => document.querySelector('#leave').click())]); await p.waitForTimeout(200); const o = await saved(p); assert.deepEqual([o.log.length, o.kg, cloud.closed, await p.evaluate(() => localStorage.getItem('cyberpad.cuenta'))], [0, 0, true, null]); await enter(p, cloud); const r = await saved(p); assert.deepEqual([r.log.length, r.kg, r.i], [2, 75, 4]);
    await done(p);
  });
  test('base de datos nueva: se vuelve a subir todo', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 3, kg: 75, log: [entry(1000)], days: { '2026-01-02': day(100, 1) } }); await enter(a, cloud); for (const t of ['sesiones', 'dias', 'aparatos', 'ajustes']) await cloud.rows(`delete from cyberpad.${t} where usuario = $1`); await sync(a); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 1); assert.equal((await cloud.rows("select valor from cyberpad.ajustes where clave = 'peso' and usuario = $1"))[0].valor, 75);
    await done(a);
  });
  test('cambio hecho a mano en el panel: llega al aparato', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 3, log: [entry(1000)], days: {} }); await enter(a, cloud); await cloud.rows("update cyberpad.sesiones set nombre = 'Corregida' where usuario = $1"); await sync(a); assert.equal((await saved(a)).log[0].n, 'Corregida');
    await done(a);
  });
  test('datos dañados con cuenta: se recuperan de la base de datos', async () => {
    const cloud = await supabase();
    const p = await cloud.device({ i: 4, kg: 75, log: [entry(1000)], days: {} }); await enter(p, cloud); await p.route('**/vacia', r => r.fulfill({ body: '<p>' })); await p.goto(URL0 + 'vacia'); await p.evaluate(k => localStorage.setItem(k, '{"i":4,"lo'), KEY); await p.goto(URL0); await p.waitForTimeout(300); await idle(p); const o = await saved(p); assert.deepEqual([o.i, o.kg, o.log.length], [4, 75, 1]);
    await done(p);
  });
  test('nombres con caracteres rotos: se suben igual', async () => {
    const cloud = await supabase();
    const p = await cloud.device({ i: 0, days: {}, log: [entry(1000, { n: 'a\ud83d\u0000b "ñ" \\ud83d 🏔' })] }); assert.equal(await enter(p, cloud), ''); assert.equal((await cloud.rows('select nombre from cyberpad.sesiones where usuario = $1'))[0].nombre, 'ab "ñ" \\ud83d 🏔');
    await done(p);
  });
  test('sin entrar: todo funciona y nada sale del aparato', async () => {
    const cloud = await supabase();
    const p = await cloud.device(); await session(p); await p.waitForTimeout(200); assert.equal(cloud.calls, 0); assert.equal((await saved(p)).log.length, 1);
    await done(p);
  });
  test('clave antigua de GitHub: se borra', async () => {
    const p = await device(); await p.evaluate(() => localStorage.setItem('cyberpad.github', '{}')); await p.reload(); assert.equal(await p.evaluate(() => localStorage.getItem('cyberpad.github')), null);
    await done(p);
  });
  test('navegador borrado: al entrar vuelve todo', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 7, kg: 75, log: [entry(1000)], days: { '2026-01-02': day(1000, 1) } }); await enter(a, cloud); const z = await cloud.device(); await enter(z, cloud); const o = await saved(z); assert.deepEqual([o.i, o.kg, o.log.length, Object.values(o.far)[0]['2026-01-02'].s], [7, 75, 1, 1000]);
    await done(a, z);
  });
  test('el detalle llega al otro aparato', async () => {
    const cloud = await supabase();
    const s = entry(1000, { a: 500, m: true, p: [[0, 3, 0], [60, 4, 5]] }), a = await cloud.device({ i: 1, days: {}, log: [s] }), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud); assert.deepEqual((await saved(z)).log, [s]);
    await done(a, z);
  });
});
