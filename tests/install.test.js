// Instalable, sin internet y siempre con la última versión.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { browser, done, enter, hidden, site, supabase, tap, text, WEB } from './apoyo.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const sites = []; after(() => sites.forEach(s => s.close()));
// Cada prueba con su propio servidor, para poder cambiar la versión, frenarlo o tirarlo.
async function open({ setup, cloud, ...opt } = {}) {
  const s = await site(); sites.push(s);
  const c = await browser.newContext(opt); if (setup) await c.addInitScript(setup);
  await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); if (cloud) await c.route(/supabase\.co\//, r => cloud.handle(r));
  const p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.stack)); p.site = s;
  await p.goto(s.url); return p;
}
const ready = p => p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise(r => setTimeout(r, 300))));

test('el simulador no se publica', () => {
  const files = fs.readdirSync(WEB, { recursive: true }).map(String); assert.ok(!files.some(f => /^sim|cinta\.js$/.test(f)), files.join());
  assert.doesNotMatch(fs.readFileSync(path.join(WEB, 'index.html'), 'utf8'), /window\.belt|sim\//);
});
describe('aplicación instalada', { concurrency: 3 }, () => {
  test('cumple los requisitos para instalarse', async () => {
    const p = await open(), s = await p.context().newCDPSession(p); await ready(p); await p.reload(); await p.waitForTimeout(300);
    const m = await s.send('Page.getAppManifest'); assert.deepEqual(m.errors, []);
    assert.deepEqual((await s.send('Page.getInstallabilityErrors')).installabilityErrors.filter(x => x.errorId !== 'in-incognito'), []);
    for (const i of JSON.parse(m.data).icons) assert.equal((await p.request.get(p.site.url + i.src)).status(), 200, i.src);
    await done(p);
  });
  test('sin internet abre, hace una sesión y la recupera al recargar', async () => {
    const p = await open(); await ready(p); await p.context().setOffline(true); await p.reload(); assert.equal(await text(p, '#tname'), 'Base');
    await p.click('#tgo'); await p.waitForTimeout(700); await p.reload(); await p.waitForTimeout(200); assert.equal(await hidden(p, '#doing'), false);
    await p.goto(`${p.site.url}?x=1`); assert.match(await p.title(), /CyberPad/); await done(p);
  });
  test('una versión nueva se ve al abrir, y es la que queda sin internet', async () => {
    const p = await open(); await ready(p); p.site.title = ' NUEVA'; await p.reload(); assert.match(await p.title(), /NUEVA/);
    await p.context().setOffline(true); await p.reload(); assert.match(await p.title(), /NUEVA/); await done(p);
  });
  test('con la red lenta o el servidor caído abre la guardada', async () => {
    const p = await open(); await ready(p); p.site.slow = 9000; const t = Date.now(); await p.reload(); const ms = Date.now() - t; p.site.slow = 0; assert.ok(ms > 3500 && ms < 7000, `${ms} ms`);
    p.site.status = 503; await p.reload(); assert.match(await p.title(), /CyberPad/); await done(p);
  });
  test('la base de datos no pasa por la caché', async () => {
    const cloud = await supabase(), p = await open({ cloud }); await ready(p); await p.reload(); assert.equal(await enter(p, cloud), ''); assert.ok(cloud.calls > 0);
    const urls = await p.evaluate(async () => { const o = []; for (const c of await caches.keys()) for (const r of await (await caches.open(c)).keys()) o.push(r.url); return o; });
    assert.ok(urls.length >= 5 && urls.every(x => x.startsWith(p.site.url) || x.startsWith('https://fonts')), urls.join()); await done(p);
  });
  test('no borra lo guardado por otras webs del mismo dominio', async () => {
    const s = await site(); sites.push(s); const c = await browser.newContext(), p = await c.newPage(); p.errors = [];
    await p.goto(new URL('/otra/', s.url).href); await p.evaluate(async () => { await caches.open('otra-web'); await caches.open('cyberpad-0'); });
    await p.goto(s.url); await ready(p); assert.deepEqual((await p.evaluate(() => caches.keys())).sort(), ['cyberpad-1', 'otra-web']); await done(p);
  });
  test('el botón Instalar aparece cuando el navegador lo ofrece y se va al instalar', async () => {
    const p = await open(); await p.click('[data-m=more]'); assert.equal(await hidden(p, '#appbox'), true);
    await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.asked = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
    assert.ok(await p.isVisible('#install')); await p.click('#install'); await p.waitForTimeout(50); assert.ok(await p.evaluate(() => window.asked)); assert.equal(await hidden(p, '#appbox'), true); await done(p);
  });
  test('en el iPhone fuera de Bluefy lo explica y copia la dirección', async () => {
    const p = await open({ userAgent: IPHONE, permissions: ['clipboard-read', 'clipboard-write'], setup: () => { Object.defineProperty(navigator, 'bluetooth', { value: undefined }); } });
    await p.click('#go'); await p.waitForTimeout(100); assert.match(await text(p, '#msg'), /Dirección copiada/); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), p.site.url);
    await p.click('[data-m=more]'); assert.match(await text(p, '#apptext'), /solo se conecta desde Bluefy/); assert.equal(await p.isVisible('#install'), false); await done(p);
  });
  test('sin service worker ni turnos, como puede pasar en Bluefy, todo sigue', async () => {
    const p = await open({ userAgent: IPHONE, setup: () => { for (const [k, v] of [['serviceWorker', undefined], ['locks', undefined], ['storage', undefined], ['bluetooth', {}]]) Object.defineProperty(navigator, k, { value: v }); } });
    await p.waitForTimeout(200); await tap(p, '#tgo'); await p.waitForTimeout(200); assert.equal(await hidden(p, '#doing'), false); assert.equal(await hidden(p, '#appbox'), true); assert.ok(await p.evaluate(() => localStorage.getItem('cyberpad.plan'))); await done(p);
  });
});
