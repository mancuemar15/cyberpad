// El dedo de verdad: solo cuenta un toque corto y quieto. docs/adr/0016.
import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';
import { visit } from '../sim/momentos.js';
import { serve } from '../sim/servidor.js';
import { browser, sleep } from './apoyo.js';

const server = await serve(), url = `http://localhost:${server.address().port}/`; after(() => server.close());

const open = name => visit(browser, url, name, { size: 'iphone', hasTouch: true, isMobile: true }), orders = p => p.evaluate(() => window.belt.orders.length);
// hold: lo que se queda apoyado, en ms. dx y dy: lo que se mueve, en px. during: qué mirar antes de levantarlo.
async function finger(p, target, { hold = 60, dx = 0, dy = 0, during } = {}) {
  await target.scrollIntoViewIfNeeded(); const c = await p.context().newCDPSession(p), r = await target.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2, touch = (type, a, b) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a, y: b }] });
  await touch('touchStart', x, y); for (let n = 1; n <= 5 && (dx || dy); n++) await touch('touchMove', x + dx * n / 5, y + dy * n / 5);
  await sleep(hold); const seen = during && await during(); await touch('touchEnd'); await sleep(120); await p.clock.runFor(300); return seen;
}
const by = id => p => p.locator(`[data-testid=${id}]`).first(), role = (kind, name) => p => p.getByRole(kind, { name }).first();
const page = p => p.evaluate(() => document.querySelector('[aria-current=page]')?.textContent ?? 'entreno'), checked = name => p => p.getByRole('switch', { name }).isChecked();
const CONTROLS = [
  ['una pestaña', 'hoy', by('ir-data'), page], ['Empezar', 'hoy', by('empezar'), page], ['Parar', 'hoy-en-marcha', by('parar'), orders], ['Parar en el entreno', 'entreno-fuerte', by('parar'), orders],
  ['un desplegable', 'hoy', role('button', 'Cómo es esta sesión'), p => p.getByRole('button', { name: 'Cómo es esta sesión' }).getAttribute('aria-expanded')], ['una fila', 'rutas', role('button', /^O Cebreiro/), p => p.evaluate(() => document.querySelector('h2')?.textContent)],
  ['una opción', 'trabajar', p => p.getByText('Llamadas', { exact: true }), p => p.getByRole('radio', { name: 'Llamadas' }).isChecked()], ['un interruptor', 'hoy', p => p.locator('label', { hasText: 'Cambios automáticos' }), checked(/Cambios automáticos/)],
  ['pasar de tramo', 'hoy', role('button', 'Tramo siguiente'), p => p.locator('[data-testid=ajustes-tramo]').textContent()], ['una barra', 'hoy', by('elegible'), p => p.locator('[data-testid=ajustes-tramo]').textContent()],
];
describe('un toque', { concurrency: 4 }, () => {
  for (const [what, state, find, look] of CONTROLS) test(`${what}: corto sí; apoyado o resbalado, no`, async () => {
    const wrong = []; for (const [how, gesture, acts] of [['corto', {}, true], ['algo lento', { hold: 300 }, true], ['con un temblor', { dx: 4, dy: 5 }, true], ['apoyado', { hold: 800 }, false], ['resbalando 25 px', { dy: 25 }, false], ['deslizando', { dy: -90 }, false]]) {
      const p = await open(state), before = await look(p); await finger(p, find(p), gesture); if ((await look(p) !== before) !== acts) wrong.push(`${how}: ${acts ? 'no pulsa' : 'pulsa'}`); assert.deepEqual(p.errors ?? [], []); await p.context().close();
    }
    assert.deepEqual(wrong, []);
  });
  test('al pasarse de tiempo el botón se suelta a la vista, sin esperar a levantar el dedo', async () => {
    const p = await open('hoy'), b = p.locator('[data-testid=empezar]'), on = () => b.getAttribute('data-pressed'); const [a, z] = await finger(p, b, { during: async () => { const first = await on(); await p.clock.runFor(700); return [first, await on()]; } }); assert.deepEqual([a, z], ['true', null]); assert.equal(await page(p), 'Hoy'); await p.context().close();
  });
  test('si el toque de Parar no cuenta, lo dice, y el siguiente sí para', async () => {
    const p = await open('entreno-fuerte'), b = p.locator('[data-testid=parar]'), n = await orders(p), h = (await b.boundingBox()).height; await finger(p, b, { hold: 800 }); assert.match(await b.textContent(), /No ha parado.*toque corto/); assert.equal((await b.boundingBox()).height, h); assert.equal(await orders(p), n);
    await finger(p, b); assert.ok(await orders(p) > n); await p.context().close();
  });
  test('el aviso de Parar cabe en una línea, también en el pequeño', async () => {
    for (const name of ['hoy-en-marcha', 'entreno-fuerte']) { const p = await open(name), b = p.locator('[data-testid=parar]'); await finger(p, b, { hold: 800 }); const [lines, cut] = await b.evaluate(e => { const s = e.querySelector('small'), r = document.createRange(); r.selectNodeContents(s); const box = e.getBoundingClientRect(), t = e.querySelector('span').getBoundingClientRect(); return [new Set([...r.getClientRects()].map(x => Math.round(x.top))).size, t.top < box.top || t.bottom > box.bottom]; }); assert.deepEqual([name, lines, cut], [name, 1, false]); await p.context().close(); }
  });
  test('en un campo de texto el dedo apoyado sigue valiendo, para pegar', async () => { const p = await open('ajustes'), f = p.locator('input[type=email], input[type=text], textarea').first(); await finger(p, f, { hold: 800 }); await f.tap(); assert.equal(await p.evaluate(() => ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)), true); await p.context().close(); });
});
test('la gráfica no llega al borde: la primera y la última barra se tocan bien, y con los botones se pasa de una a otra', async () => {
  const p = await open('hoy'), told = () => p.locator('[data-testid=ajustes-tramo]').textContent(), box = await p.locator('[data-testid=elegible]').boundingBox(), bars = await p.evaluate(() => [...document.querySelectorAll('[data-testid=elegible] [data-i]')].map(x => { const r = x.getBoundingClientRect(); return [r.left, r.right]; }));
  assert.ok(bars[0][0] >= 20 && bars.at(-1)[1] <= 370, `de ${bars[0][0]} a ${bars.at(-1)[1]}`); const count = bars.length, tap = x => p.touchscreen.tap(x, box.y + box.height - 20);
  await tap(bars[0][0] + 4); assert.match(await told(), new RegExp(`Tramo 1 de ${count}`)); await tap(bars.at(-1)[1] - 3); assert.match(await told(), new RegExp(`Tramo ${count} de ${count}`)); assert.equal(await p.getByRole('button', { name: 'Tramo siguiente' }).isDisabled(), true);
  const y = (await p.locator('[data-testid=empezar]').boundingBox()).y; await p.getByRole('button', { name: 'Tramo anterior' }).tap(); assert.match(await told(), new RegExp(`Tramo ${count - 1} de`)); assert.equal((await p.locator('[data-testid=empezar]').boundingBox()).y, y, 'nada salta'); await p.context().close();
});
