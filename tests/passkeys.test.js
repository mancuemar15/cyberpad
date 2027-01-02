// Entrar sin contraseña: con la clave de acceso del teléfono, que en otro aparato se lee con un QR. El QR lo enseña el navegador; aquí se prueba todo
// lo demás, con un autenticador simulado que firma de verdad.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { authenticator, done, enter, entry, go, idle, PASSWORD, saved, supabase, tap, text, there } from './apoyo.js';

const press = async (p, id) => { await tap(p, id); await p.waitForTimeout(150); await idle(p); return text(p, 'nube'); };
describe('claves de acceso', { concurrency: 3 }, () => {
  test('se crea una vez dentro, y en otro aparato se entra con ella y llegan los datos', async () => {
    const cloud = await supabase(), phone = await cloud.device({ i: 0, kg: 75, log: [entry(1000)], days: {} }), own = await authenticator(phone); await enter(phone, cloud); assert.equal(await there(phone, 'claves'), false);
    assert.match(await press(phone, 'crear-clave'), /Clave de acceso creada/); assert.equal(cloud.keys.size, 1); assert.equal((await own.list()).length, 1); assert.match(await text(phone, 'claves'), /Contraseñas de iCloud.*Creada/); assert.equal(await there(phone, 'crear-clave'), false);
    const pc = await cloud.device(); await authenticator(pc, { from: own }); await go(pc, 'more'); assert.equal(await press(pc, 'entrar-sin-clave'), ''); assert.match(await text(pc, 'cuenta'), new RegExp(cloud.email)); assert.equal((await saved(pc)).log.length, 1);
    await pc.reload(); await pc.waitForTimeout(300); await go(pc, 'more'); assert.match(await text(pc, 'cuenta'), new RegExp(cloud.email), 'sigue dentro al recargar'); assert.ok(!(await pc.evaluate(() => JSON.stringify({ ...localStorage }))).includes(PASSWORD));
    await done(phone, pc);
  });
  test('si no se acepta, o aún no hay clave, lo dice y se puede entrar con la contraseña', async () => {
    const cloud = await supabase(), p = await cloud.device(); await authenticator(p, { yes: false }); await go(p, 'more'); await tap(p, 'entrar-sin-clave'); await p.waitForTimeout(2600); await idle(p);
    assert.match(await text(p, 'nube'), /No se ha leído ninguna clave de acceso/); assert.equal(await enter(p, cloud), ''); assert.ok(await there(p, 'cuenta')); await done(p);
  });
  test('una clave quitada deja de valer', async () => {
    const cloud = await supabase(), phone = await cloud.device(), own = await authenticator(phone); await enter(phone, cloud); await press(phone, 'crear-clave');
    await tap(phone, 'quitar-clave'); await phone.waitForTimeout(50); assert.equal(cloud.keys.size, 1, 'pide dos toques'); assert.match(await press(phone, 'quitar-clave'), /Bórrala también en Contraseñas/); assert.equal(cloud.keys.size, 0); assert.ok(await there(phone, 'crear-clave'));
    const pc = await cloud.device(); await authenticator(pc, { from: own }); await go(pc, 'more'); assert.match(await press(pc, 'entrar-sin-clave'), /ya no vale/); assert.equal(await there(pc, 'cuenta'), false); await done(phone, pc);
  });
  test('sin activar en Supabase, o en un navegador que no las admite, no estorba', async () => {
    const cloud = await supabase(); cloud.passkeys = false; const p = await cloud.device(); await authenticator(p); await go(p, 'more'); assert.match(await press(p, 'entrar-sin-clave'), /Falta activar las claves de acceso en Supabase/); await enter(p, cloud); assert.match(await press(p, 'crear-clave'), /Falta activar/);
    const old = await cloud.device(); await old.addInitScript(() => { delete window.PublicKeyCredential; }); await old.reload(); await old.waitForTimeout(200); await go(old, 'more'); assert.equal(await there(old, 'entrar-sin-clave'), false); assert.ok(await there(old, 'entrar-ya')); await done(p, old);
  });
});
