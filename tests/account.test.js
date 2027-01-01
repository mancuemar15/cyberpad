// Cuenta y base de datos, desde la web.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { alertOf, beat, day, device, done, end, enter, entry, finished, go, idle, isOn, KEY, PASSWORD, rate, saved, session, supabase, sync, tap, text, there, today, turn, URL0 } from './apoyo.js';

describe('cuenta y base de datos', { concurrency: 3 }, () => {
  test('móvil con historial y ordenador nuevo: se igualan', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 7, off: 1, seed: 7, kg: 75, log: [entry(1000), entry(2000)], days: { '2026-01-02': day(1000, 1, 50) } }), z = await cloud.device();
    assert.equal(await enter(a, cloud), ''); assert.equal(await enter(z, cloud), ''); const o = await saved(z); assert.deepEqual([o.i, o.off, o.kg, o.log], [7, 1, 75, [entry(1000), entry(2000)]]);
    assert.match(await text(z, 'aparatos'), /\(este\)/); await sync(a); const r = (await saved(a)).rev; await sync(z); await sync(a); assert.equal(cloud.last.cambios.sesiones.length, 0, 'lo ya subido no se repite'); assert.deepEqual(cloud.last.cambios.dias, {}); assert.equal((await saved(a)).rev, r);
    const [x] = await cloud.rows('select count(*)::int as n, sum(segundos)::int as s from cyberpad.sesiones where usuario = $1'); assert.deepEqual(x, { n: 2, s: 3600 });
    await done(a, z);
  });
  test('terminar en uno avanza el plan en el otro, sin pulsar nada', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 3, kg: 70, log: [entry(1000)], days: {}, run: finished() }, { inside: true }), z = await cloud.device(); await idle(a); await enter(z, cloud); assert.equal((await saved(z)).i, 3);
    await rate(a, '0'); await z.reload(); await z.waitForTimeout(200); await idle(z); const x = await saved(a), y = await saved(z); assert.deepEqual([y.i, y.log], [x.i, x.log]); assert.notEqual(y.i, 3, 'la semana ya tiene una sesión hecha');
    await done(a, z);
  });
  test('la dureza de los días duros viaja entre aparatos, y uno que no la ha tocado no la borra', async () => {
    const cloud = await supabase(), old = { i: 3, off: 1, log: [entry(1000)], days: {} }, a = await cloud.device(old), z = await cloud.device({ ...old, steep: 5, at: { off: 1000, steep: 1000 } });
    await enter(a, cloud); assert.equal(cloud.last.cambios.ajustes.dureza_dias_duros, undefined, 'sin tocar no se sube'); assert.equal((await saved(a)).steep, null);
    await enter(z, cloud); await sync(a); await sync(z); const x = await saved(a), y = await saved(z); assert.deepEqual([x.steep, y.steep, x.off, y.off], [5, 5, 1, 1]);
    await a.reload(); await a.waitForTimeout(200); assert.equal((await saved(a)).steep, 5, 'y sigue tras recargar');
    await done(a, z);
  });
  test('sesiones en los dos sin conexión: ninguna se pierde', async () => {
    const cloud = await supabase();
    const s = { i: 3, kg: 70, log: [entry(1000)], days: {} }, a = await cloud.device({ ...s, run: finished() }, { inside: true }), z = await cloud.device({ ...s, run: finished() }, { inside: true }); await idle(a); await idle(z);
    cloud.mode = 'off'; await rate(a, '0'); await rate(z, '1'); assert.match(await text(a, 'nube'), /Sin conexión/); assert.equal(await alertOf(a), '');
    cloud.mode = ''; await sync(a); await sync(z); await sync(a);
    const x = await saved(a), y = await saved(z); assert.equal(x.log.length, 3); assert.deepEqual(x.log, y.log); assert.deepEqual([x.i, y.i, x.off, y.off, x.steep, y.steep], [0, 0, 0, 0, 1, 1], 'era un día duro: solo sube la dureza de esos días');
    await done(a, z);
  });
  test('mismo día en dos aparatos: se suma', async () => {
    const cloud = await supabase();
    const k = await (await cloud.device()).evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); });
    const a = await cloud.device({ i: 0, log: [], days: { [k]: day(600, 1, 100) } }), z = await cloud.device({ i: 0, log: [], days: { [k]: day(1200, 2, 200) } }); await enter(a, cloud); await enter(z, cloud); await sync(a);
    for (const p of [a, z]) assert.deepEqual(await today(p), ['300', '3,00', '30']);
    await done(a, z);
  });
  test('copia pasada a mano antes de entrar: no cuenta doble', async () => {
    const cloud = await supabase();
    const s = { i: 1, log: [entry(1000)], days: { '2026-01-02': day(3600, 5, 100) } }, a = await cloud.device(s), z = await cloud.device(s); await enter(a, cloud); await enter(z, cloud); await sync(a);
    await go(a, 'data'); assert.match(await text(a, 'por-dia'), /5,0 km.*60 min/); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 1);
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
    const a = await cloud.device({ i: 1, log: [], days: {}, run: finished() }, { inside: true }); await idle(a); cloud.before = async () => { await tap(a, 'valorar-1'); }; await sync(a); await a.waitForTimeout(1300); await idle(a); assert.equal((await cloud.rows('select nombre, como_fue from cyberpad.sesiones where usuario = $1'))[0].como_fue, 1); assert.deepEqual((await saved(a)).out.log, []);
    await done(a);
  });
  test('la cinta pasa del móvil al ordenador en marcha: sin contar doble', async () => {
    const cloud = await supabase();
    const a = await cloud.device(null, { belt: 1 }), z = await cloud.device(null, { belt: 1 }); await enter(a, cloud); await enter(z, cloud);
    const plug = p => tap(p, 'conectar');
    await plug(a); await a.waitForTimeout(300); await beat(a, { kmh: 3, s: 10, m: 8, n: 15 }); await beat(a, { s: 600, m: 500, n: 900 }); await plug(a); await a.waitForTimeout(300); await idle(a);
    await plug(z); await z.waitForTimeout(400); await beat(z, { kmh: 3, s: 700, m: 580, n: 1050 }); await plug(z); await z.waitForTimeout(300); await idle(z); await sync(a);
    for (const p of [a, z]) assert.deepEqual(await today(p), ['1.050', '0,58', '11']);
    await done(a, z);
  });
  test('sesión sin cinta descartada o guardada: la base de datos cuadra', async () => {
    const cloud = await supabase();
    const a = await cloud.device(); await enter(a, cloud); await go(a, 'train'); await tap(a, 'empezar'); await a.waitForTimeout(1500); await sync(a); const sum = async () => Number((await cloud.rows('select coalesce(sum(segundos), 0) as s from cyberpad.dias where usuario = $1'))[0].s); assert.ok(await sum() < .01);
    await end(a); await rate(a, 'x'); assert.ok(await sum() < .01); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 0);
    await go(a, 'train'); await tap(a, 'empezar'); await a.waitForTimeout(1500); await end(a); await sync(a); assert.ok(await sum() < .01); await rate(a, '0'); assert.ok(await sum() > 1);
    await done(a);
  });
  test('peso y preferencias: vale el último cambio', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 5, kg: 75, log: [entry(1000)], days: {} }), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud);
    await go(z, 'more'); await z.fill('[data-testid=peso]', '74'); await z.press('[data-testid=peso]', 'Tab'); await turn(z, 'voz'); await sync(z); await sync(a); const o = await saved(a); assert.deepEqual([o.kg, o.snd], [74, false]); assert.equal(await a.inputValue('[data-testid=peso]'), '74'); assert.equal(await isOn(a, 'voz'), false);
    await done(a, z);
  });
  test('otro aparato no activa los cambios automáticos a mitad de sesión', async () => {
    const cloud = await supabase();
    const a = await cloud.device({ i: 0, auto: false, log: [], days: {} }), z = await cloud.device(); await enter(a, cloud); await enter(z, cloud); await go(a, 'train'); await tap(a, 'empezar'); await go(z, 'train'); await turn(z, 'automatico'); await sync(z); await sync(a); assert.equal((await saved(a)).auto, false);
    await end(a); await rate(a, 'x'); await sync(a); assert.equal((await saved(a)).auto, true, 'al terminar sí');
    await done(a, z);
  });
  test('entrar: errores claros, y la contraseña no se guarda', async () => {
    const cloud = await supabase();
    const p = await cloud.device(); assert.ok(await there(p, 'invitado')); assert.match(await enter(p, cloud, 'mala'), /no son correctos/); cloud.mode = 'off'; assert.match(await enter(p, cloud), /Sin conexión/); cloud.mode = '540'; assert.match(await enter(p, cloud), /en pausa/); cloud.mode = '404'; assert.match(await enter(p, cloud), /Falta preparar/); assert.match(await alertOf(p), /no se están guardando/);
    cloud.mode = ''; await sync(p); assert.equal(await alertOf(p), ''); const all = await p.evaluate(() => JSON.stringify({ ...localStorage })); assert.ok(!all.includes(PASSWORD)); assert.equal(await there(p, 'entrar'), false); await go(p, 'train'); assert.equal(await there(p, 'invitado'), false);
    await p.reload(); await p.waitForTimeout(300); await idle(p); assert.match(await text(p, 'cuenta'), /^u.*Guardado en la base de datos hace un momento/);
    await done(p);
  });
  test('pase caducado: se renueva solo, también si lo rechaza el servidor', async () => {
    const cloud = await supabase();
    const p = await cloud.device(); cloud.life = 30; await enter(p, cloud); const n = cloud.passes; await sync(p); assert.ok(cloud.passes > n); cloud.life = 3600; await sync(p); cloud.access.clear(); assert.equal(await sync(p), '');
    await done(p);
  });
  test('cuenta cerrada desde fuera: avisa, no pierde nada y al volver sube lo pendiente', async () => {
    const cloud = await supabase();
    const p = await cloud.device({ i: 1, log: [entry(1000)], days: {} }); await enter(p, cloud); cloud.access.clear(); cloud.refresh.clear(); await session(p); assert.match(await alertOf(p), /Vuelve a entrar/); assert.ok(await there(p, 'entrar')); assert.equal((await saved(p)).log.length, 2); await enter(p, cloud); assert.equal(await alertOf(p), ''); assert.equal((await cloud.rows('select 1 from cyberpad.sesiones where usuario = $1')).length, 2);
    await done(p);
  });
  test('salir: borra la copia local solo si está todo subido', async () => {
    const cloud = await supabase();
    const p = await cloud.device({ i: 4, kg: 75, log: [entry(1000)], days: {} }); await enter(p, cloud); cloud.mode = 'off'; await session(p); await tap(p, 'salir'); await p.waitForTimeout(150); await idle(p); assert.match(await text(p, 'nube'), /Sigues dentro/); assert.equal((await saved(p)).log.length, 2);
    cloud.mode = ''; await Promise.all([p.waitForNavigation(), tap(p, 'salir')]); await p.waitForTimeout(200); const o = await saved(p); assert.deepEqual([o.log.length, o.kg, cloud.closed, await p.evaluate(() => localStorage.getItem('cyberpad.cuenta'))], [0, 0, true, null]); await enter(p, cloud); const r = await saved(p); assert.deepEqual([r.log.length, r.kg, r.i], [2, 75, 4]);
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
