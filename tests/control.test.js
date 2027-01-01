// Las reglas de seguridad de docs/seguridad.md, en la web ya compilada. Si falla una de estas pruebas, no se publica.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { alertOf, device, disabled, done, DOWN, FLATTER, orders, sleep, STEEPER, tap, text, there, UP } from './apoyo.js';

const ASK = '00', START = '07', STOP = '08 01', PAUSE = '08 02';
const speeds = list => list.filter(x => x.startsWith('02')).map(x => { const [, a, b] = x.split(' ').map(y => parseInt(y, 16)); return (a | b << 8) / 100; });
const slopes = list => list.filter(x => x.startsWith('03')).map(x => { const [, a, b] = x.split(' ').map(y => parseInt(y, 16)); return (a | b << 8) / 10; });
// Conecta con la banda a la velocidad que se pida y espera a que la web lo sepa.
async function connected(kmh = 0, state = null, belt = {}) {
  const p = await device(state, { belt: true });
  await p.evaluate(o => Object.assign(window.belt, { kmh: o.kmh, goal: o.kmh, auto: true }, o.belt), { kmh, belt });
  await tap(p, 'conectar'); await p.waitForFunction(() => window.belt.orders.length > 0 && !!document.querySelector('[data-testid=parar]')); await sleep(700);
  return p;
}
const all = async (p, ids) => { for (const x of ids) await tap(p, x); };
// Fuera de una sesión, los mandos salen al tocar la velocidad.
const knobs = async p => { if (await there(p, UP)) return; await p.evaluate(() => document.querySelector('[data-testid=mandos] button').click()); await sleep(50); };
const settle = (p, kmh) => p.waitForFunction(k => window.belt.kmh === k, kmh, { timeout: 15000 });

describe('control de la cinta', { concurrency: 4 }, () => {
  test('conectar solo pide el control: no mueve nada', async () => {
    const p = await connected(); await sleep(1500);
    assert.deepEqual(await orders(p), [ASK]); await done(p);
  });
  test('arrancar pide dos toques seguidos', async () => {
    const p = await connected();
    await tap(p, 'arrancar'); await sleep(800); assert.deepEqual(await orders(p), [ASK]); assert.match(await text(p, 'arrancar'), /Toca otra vez/);
    await sleep(4200); await tap(p, 'arrancar'); await sleep(300); assert.deepEqual(await orders(p), [ASK], 'pasados 4 segundos vuelve a contar como el primero');
    await tap(p, 'arrancar'); await settle(p, 1); await sleep(700); assert.deepEqual(await orders(p), [ASK, START]); await done(p);
  });
  test('empezar una sesión no arranca la banda ni manda nada con ella quieta', async () => {
    const p = await connected(0, { i: 0, auto: true, log: [], days: {} });
    await tap(p, 'empezar'); await sleep(3500); await all(p, [UP, STEEPER, DOWN, FLATTER]); await sleep(500);
    assert.deepEqual(await orders(p), [ASK]); await done(p);
  });
  test('la velocidad cambia en pasos de 0,5 como máximo y la cuesta de una vez', async () => {
    const p = await connected(3);
    await knobs(p); for (let i = 0; i < 5; i++) await tap(p, UP); for (let i = 0; i < 3; i++) await tap(p, STEEPER);
    await settle(p, 5.5); const k = [3, ...speeds(await orders(p))];
    for (let i = 1; i < k.length; i++) assert.ok(k[i] - k[i - 1] <= .5 + 1e-9, k.join(' ')); assert.equal(k.at(-1), 5.5); assert.equal(slopes(await orders(p)).at(-1), 3); await done(p);
  });
  test('nunca pasa de 6 km/h ni del 14 %', async () => {
    const p = await connected(5); await knobs(p);
    for (let i = 0; i < 20; i++) await all(p, [UP, STEEPER]);
    await settle(p, 6); await sleep(1200); const o = await orders(p); assert.equal(Math.max(...speeds(o)), 6); assert.equal(Math.max(...slopes(o)), 14); await done(p);
  });
  test('parar adelanta a lo que estuviera en espera', async () => {
    const p = await connected(1.5); await knobs(p);
    for (let i = 0; i < 8; i++) await tap(p, UP); await sleep(900); await tap(p, 'parar'); await settle(p, 0); await sleep(2500);
    const o = await orders(p), at = o.indexOf(STOP); assert.ok(at > 1, o.join()); assert.deepEqual(o.slice(at), [STOP], 'después de parar no sale nada más'); assert.equal(await text(p, 'aviso-cinta'), ''); await done(p);
  });
  test('parar durante la cuenta atrás: si la banda arranca después, la para otra vez', async () => {
    const p = await connected(); await tap(p, 'arrancar'); await tap(p, 'arrancar'); await sleep(200); await tap(p, 'parar');
    await p.waitForFunction(() => window.belt.kmh > 0); await settle(p, 0); await sleep(1500);
    const o = await orders(p); assert.deepEqual(o.slice(0, 2), [ASK, START]); assert.ok(o.length >= 4 && o.slice(2).every(x => x === STOP), o.join()); assert.equal(await p.evaluate(() => window.belt.kmh), 0); await done(p);
  });
  test('parar durante la cuenta atrás: no vuelve a intentar el arranque', async () => {
    const p = await connected(0, null, { starts: false }); await tap(p, 'arrancar'); await tap(p, 'arrancar'); await sleep(1000); await tap(p, 'parar'); await sleep(9000);
    const o = await orders(p); assert.equal(o.filter(x => x === START).length, 1, o.join()); assert.ok(o.slice(2).every(x => x === STOP), o.join()); await done(p);
  });
  test('parar sale al momento aunque la cinta no haya contestado a lo anterior', async () => {
    const p = await connected(3, null, { silent: false }); await knobs(p); await p.evaluate(() => { window.belt.silent = true; }); await tap(p, UP); await sleep(300);
    const t = await p.evaluate(() => { const t = Date.now(); document.querySelector('[data-testid=parar]').click(); return t; }); await settle(p, 0); const x = await p.evaluate(() => window.belt.orders.find(x => x.hex === '08 01').t);
    assert.ok(x - t < 500, `${x - t} ms`); await done(p);
  });
  test('si la banda no para, insiste tres veces y avisa, aunque conteste que sí', async () => {
    const p = await connected(3, null, { deaf: 1 });
    await tap(p, 'parar'); await p.waitForFunction(() => /NO SE HA PARADO/.test(document.querySelector('[data-testid=aviso-cinta]')?.textContent), null, { timeout: 15000 });
    assert.deepEqual(await orders(p), [ASK, STOP, STOP, STOP]); await done(p);
  });
  test('si la banda para, no avisa, aunque conteste que no', async () => {
    const p = await connected(3); await p.evaluate(() => { window.belt.refuse = 4; });
    await p.evaluate(() => { setTimeout(() => { window.belt.goal = 0; }, 300); document.querySelector('[data-testid=parar]').click(); }); await settle(p, 0); await sleep(1500);
    assert.equal(await text(p, 'aviso-cinta'), ''); assert.deepEqual((await orders(p)).slice(1).filter(x => x !== STOP), []); await done(p);
  });
  test('pausar la sesión detiene la banda', async () => {
    const p = await connected(3); await tap(p, 'empezar'); await sleep(600); await tap(p, 'pausa'); await settle(p, 0); await sleep(700);
    assert.equal((await orders(p)).at(-1), PAUSE); assert.equal(await text(p, 'pausa'), 'Seguir'); await done(p);
  });
  test('en automático manda una vez por tramo y respeta lo que se cambie a mano', async () => {
    const p = await connected(2, { i: 0, auto: true, log: [], days: {} });
    await tap(p, 'empezar'); await settle(p, 3); await sleep(1500); const first = await orders(p); assert.deepEqual(slopes(first), [0]); assert.equal(speeds(first).at(-1), 3);
    await p.evaluate(() => { window.belt.goal = 2.2; }); await settle(p, 2.2); await sleep(3000); assert.deepEqual(await orders(p), first, 'no corrige el mando');
    await tap(p, 'siguiente'); await settle(p, 4); await sleep(800); assert.deepEqual(slopes(await orders(p)), [0, 1], 'en el tramo siguiente, otra vez'); await done(p);
  });
  test('sin cambios automáticos no manda nada durante la sesión', async () => {
    const p = await connected(3, { i: 0, auto: false, log: [], days: {} });
    await tap(p, 'empezar'); await sleep(3200); await tap(p, 'siguiente'); await sleep(3200); assert.deepEqual(await orders(p), [ASK]); await done(p);
  });
  test('tras un corte solo vuelve a pedir el control', async () => {
    const p = await connected(3, { i: 0, auto: true, log: [], days: {} });
    await tap(p, 'empezar'); await sleep(3500); const before = (await orders(p)).length; await p.evaluate(() => { window.belt.goal = 2; window.belt.far = true; window.belt.cut(); }); await sleep(300); assert.match(await text(p, 'suelo'), /Conexión perdida.*puede seguir en marcha.*mando/, 'avisa de que la cinta puede seguir en marcha'); assert.match(await text(p, 'parar'), /No llega/); await p.evaluate(() => { window.belt.far = false; });
    await p.waitForFunction(n => window.belt.orders.length > n, before, { timeout: 10000 }); await sleep(4000); assert.deepEqual((await orders(p)).slice(before), [ASK]); assert.doesNotMatch(await text(p, 'suelo'), /Conexión perdida/); await done(p);
  });
  test('con datos viejos no manda velocidad ni cuesta', async () => {
    const p = await connected(3); await knobs(p); await p.evaluate(() => { window.belt.auto = false; }); await sleep(3700);
    await all(p, [UP, STEEPER, DOWN, FLATTER]); await sleep(500); assert.deepEqual(await orders(p), [ASK]); assert.equal(await disabled(p, UP), true); await done(p);
  });
  test('si pierde el permiso, lo pide otra vez y repite la orden', async () => {
    const p = await connected(3); await knobs(p); await p.evaluate(() => { window.belt.refuse = 5; }); await tap(p, STEEPER); await p.waitForFunction(() => window.belt.inc === 1);
    assert.deepEqual(await orders(p), [ASK, '03 0a 00', ASK, '03 0a 00']); await done(p);
  });
  test('al recargar a mitad de sesión no arranca ni cambia nada', async () => {
    const p = await connected(3, { i: 0, auto: true, log: [], days: {} }); await tap(p, 'empezar'); await sleep(1000); await p.reload(); await sleep(2500);
    assert.deepEqual(await orders(p), []); assert.ok(await there(p, 'caminando')); assert.equal(await alertOf(p), ''); await done(p);
  });
});
