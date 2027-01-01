// Lo que ve quien camina: Parar siempre entero, nada que se mueva, nada que se corte y todo lo que se pulsa, grande. docs/adr/0011.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { PAGES, SIZES, visit, WALKING } from '../sim/momentos.js';
import { serve } from '../sim/servidor.js';
import { browser, tap } from './apoyo.js';

let srv, url; before(async () => { srv = await serve(); url = `http://localhost:${srv.address().port}/`; }); after(() => srv.close());
const open = (name, opt) => visit(browser, url, name, { reducedMotion: 'reduce', ...opt });
// Dónde está y cuánto mide cada pieza.
const PARTS = { velocidad: '[data-testid=velocidad] b', cuesta: '[data-testid=cuesta] b', tiempo: '[data-testid=tiempo] b', suelo: '[data-testid=suelo]', parar: '[data-testid=parar]' };
const places = p => p.evaluate(parts => Object.fromEntries(Object.entries(parts).map(([k, q]) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return [k, [r.x, r.y, r.height, k === 'suelo' || k === 'parar' ? r.width : 0].map(x => Math.round(x)).join(' ')]; })), PARTS);
// Texto que se sale de su caja, controles pequeños y cosas fuera de la pantalla.
const faults = p => p.evaluate(() => {
  const o = [], name = e => (e.getAttribute('aria-label') ?? e.textContent).slice(0, 40), box = e => e.getBoundingClientRect(), text = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  if (document.documentElement.scrollWidth > innerWidth) o.push(`la página se sale ${document.documentElement.scrollWidth - innerWidth} px`);
  for (const b of document.querySelectorAll('button, [role=switch], [role=radio], input')) { const t = b.closest('label') ?? b, r = box(t); if (!r.width || t.closest('[hidden]') || getComputedStyle(t).clipPath !== 'none' || b.type === 'file') continue; if (r.height < 43.5 || r.width < 43.5) o.push(`${name(b)} mide ${Math.round(r.width)}×${Math.round(r.height)}`); if (b.tagName === 'BUTTON' && text(b).right > r.right + 1) o.push(`no cabe «${name(b)}»`); if (b.tagName === 'BUTTON' && text(b).height > r.height + 1) o.push(`no cabe de alto «${name(b)}»`); }
  const ground = document.querySelector('[data-testid=suelo]'); if (ground) { const g = box(ground); for (const e of ground.querySelectorAll('h2, p, dl, button, b')) { const r = e.tagName === 'BUTTON' ? box(e) : text(e); if (r.height && (r.bottom > g.bottom + 1 || r.top < g.top - 1 || r.right > g.right)) o.push(`el suelo corta «${name(e)}»`); if (getComputedStyle(e).overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1) o.push(`va aplastado «${name(e)}»`); } const list = [...ground.querySelectorAll('h2, p, dl')].map(e => [e, box(e)]).filter(x => x[1].height); for (const [a, x] of list) for (const [b, y] of list) if (a !== b && !a.contains(b) && !b.contains(a) && x.top < y.top && x.bottom > y.top + 2 && x.right > y.left + 2 && y.right > x.left + 2) o.push(`se pisan «${name(a)}» y «${name(b)}»`); }
  return [...new Set(o)];
});
const stop = async (p, size) => { const b = await p.locator('[data-testid=parar]').boundingBox(); assert.ok(b, 'no está'); assert.ok(b.y >= 0 && b.x >= 0 && b.y + b.height <= SIZES[size].height && b.x + b.width <= SIZES[size].width, `no cabe: ${JSON.stringify(b)}`); return b; };

describe('entreno', { concurrency: 4 }, () => {
  for (const size in SIZES) test(`${size}: nada se mueve ni se corta en ${Object.keys(WALKING).length} momentos, y Parar está entero`, async () => {
    const wrong = []; let first;
    await Promise.all(Array.from({ length: 2 }, (_, k) => Object.keys(WALKING).filter((_, i) => i % 2 === k)).map(async names => { for (const name of names) {
      const p = await open(name, { size }), b = await stop(p, size); if (b.height < 72 || b.width < 300) wrong.push(`${name}: Parar mide ${b.width}×${b.height}`);
      wrong.push(...(await faults(p)).map(x => `${name}: ${x}`)); const now = await places(p); first ??= now; for (const k in now) if (now[k] !== first[k]) wrong.push(`${name}: se mueve ${k}, de ${first[k]} a ${now[k]}`); assert.deepEqual(p.errors, []); await p.context().close();
    } }));
    assert.deepEqual(wrong, []);
  });
  test('con la letra un 30 % más grande, todo sigue cabiendo', async () => { const wrong = []; for (const name of ['entreno-fuerte', 'entreno-aviso', 'entreno-pausa', 'entreno-sin-conexion', 'entreno-ajustar']) { const p = await open(name); await p.addStyleTag({ content: 'html { font-size: 130% }' }); await p.clock.runFor(500); await stop(p, 'iphone'); wrong.push(...(await faults(p)).map(x => `${name}: ${x}`)); await p.context().close(); } assert.deepEqual(wrong, []); });
});
describe('pantallas', { concurrency: 4 }, () => {
  for (const size of ['iphone', 'escritorio']) test(`${size}: nada se sale y todo lo que se pulsa mide al menos 44 px`, async () => { const wrong = []; for (const name in PAGES) { const p = await open(name, { size }); wrong.push(...(await faults(p)).map(x => `${name}: ${x}`)); if (/conectada|marcha|conexion/.test(name)) await stop(p, size); await p.context().close(); } assert.deepEqual(wrong, []); });
});
// Saltos de maquetación, medidos como los mide el navegador. Menos de 0,1 es bueno; aquí se pide casi nada.
test('nada salta al abrir, conectar, arrancar, sumar pasos, cortarse ni volver', async () => {
  const c = await browser.newContext({ viewport: SIZES.iphone, locale: 'es-ES' }), p = await c.newPage(), got = {};
  await p.addInitScript(() => { window.shifts = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.shifts.push([e.value, e.sources.map(s => s.node?.nodeName + '.' + (s.node?.className ?? '')).join(' ')]); }).observe({ type: 'layout-shift', buffered: true }); });
  const measure = async (name, act, ms) => { await p.evaluate(() => { if (window.shifts) window.shifts.length = 0; }); await act(); await p.waitForTimeout(ms); got[name] = await p.evaluate(() => window.shifts); }, belt = o => p.evaluate(o => { Object.assign(window.belt, o); }, o);
  await measure('abrir', () => p.goto(url), 2000); await measure('conectar', async () => { await belt({ auto: true }); await tap(p, 'conectar'); }, 1500); await measure('empezar', () => tap(p, 'empezar'), 800); await measure('arrancar', () => belt({ goal: 3 }), 3000);
  for (const n of [998, 9998, 99998]) await measure(`${n} pasos`, () => belt({ n }), 1200); await measure('cortarse', () => p.evaluate(() => { window.belt.far = true; window.belt.cut(); }), 1200); await measure('volver', () => belt({ far: false }), 2500);
  for (const k in got) { const sum = got[k].reduce((a, x) => a + x[0], 0); assert.ok(sum < .02, `${k}: ${sum.toFixed(3)} ${JSON.stringify(got[k])}`); } await c.close();
});
