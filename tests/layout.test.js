// Lo que ve quien camina: Parar siempre entero, nada que se mueva, nada que se corte y todo lo que se pulsa, grande. docs/adr/0011.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { PAGES, SIZES, visit, WALKING } from '../sim/momentos.js';
import { serve } from '../sim/servidor.js';
import { browser, sleep, tap } from './apoyo.js';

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

// Un dedo que se apoya en from y sube o baja hasta to, las veces que haga falta.
async function swipe(p, from, to, times = 1) {
  const c = await p.context().newCDPSession(p), touch = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 190, y }] });
  for (let n = 0; n < times; n++) { await touch('touchStart', from); for (let i = 1; i <= 12; i++) await touch('touchMove', from + (to - from) * i / 12); await touch('touchEnd'); }
  // Al soltar sigue por inercia, y lo que tarda en pararse depende de la máquina: se espera a que esté quieta, no un rato fijo.
  const at = () => p.evaluate(() => document.querySelector('main').scrollTop); let last = await at(); for (let still = 0, n = 0; still < 4; n++) { assert.ok(n < 100, 'no deja de deslizarse'); await sleep(50); const now = await at(); still = now === last ? still + 1 : 0; last = now; }
}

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
// Textos que se pisan o se salen.
const crowded = p => p.evaluate(() => {
  const main = document.querySelector('main'), side = main.getBoundingClientRect(), list = [], o = [], walk = document.createTreeWalker(main, window.NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (!n.data.trim() || !e.checkVisibility({ opacityProperty: true }) || e.closest('figure, table, [hidden]')) continue; let a = e, out = false; while (a && a !== main) { if (getComputedStyle(a).clipPath !== 'none') out = true; a = a.parentElement; } if (out) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.width > 1) list.push([n.data.trim().slice(0, 24), b]); }
  for (const [x, a] of list) { if (a.right > side.left + main.clientWidth + 1) o.push(`«${x}» se sale`); for (const [y, b] of list) if (a !== b && a.left < b.left && Math.min(a.right, b.right) - b.left > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 8) o.push(`«${x}» pisa «${y}»`); }
  return [...new Set(o)];
});
test('con la letra un 30 % más grande, nada se pisa ni se sale en ninguna pestaña', async () => {
  const wrong = [], names = Object.keys(PAGES); await Promise.all([0, 1, 2, 3].map(async k => { for (let i = k; i < names.length; i += 4) { const p = await open(names[i]); await p.addStyleTag({ content: 'html { font-size: 130% }' }); await p.clock.runFor(300); wrong.push(...(await crowded(p)).map(x => `${names[i]}: ${x}`)); await p.context().close(); } }));
  assert.deepEqual(wrong, []);
});
test('la barra de abajo no se mueve al deslizar: se desliza el contenido, nunca la página', async () => {
  const wrong = [], look = p => p.evaluate(() => { const d = document.documentElement, t = document.querySelector('nav') ?? document.querySelector('footer'), m = document.querySelector('main'); return { page: [d.scrollTop, document.body.scrollTop, d.scrollHeight - innerHeight], bar: innerHeight - t.getBoundingClientRect().bottom, top: t.getBoundingClientRect().top, inner: m.scrollTop, end: m.getBoundingClientRect().bottom, left: m.scrollHeight - m.clientHeight - m.scrollTop, bounce: getComputedStyle(d).overscrollBehaviorY }; });
  for (const name of ['hoy', 'hoy-en-marcha', 'hoy-sin-conexion', 'rutas', 'datos', 'ajustes', 'entreno-fuerte', 'entreno-pausa']) {
    const p = await open(name, { size: 'bluefy', hasTouch: true, isMobile: true }), walking = name.startsWith('entreno');
    if (name === 'hoy-en-marcha') await p.evaluate(() => { setInterval(() => { window.emit(); }, 1000); });   // como la de verdad: callada, a los 6 s sale el aviso de dato viejo y cambia el alto a mitad de prueba
    const first = await look(p), low = first.end - 20, high = 80;
    const same = (now, when) => { if (now.page.some(Boolean)) wrong.push(`${name}, ${when}: se desliza la página (${now.page})`); if (now.bar !== 0 || now.top !== first.top) wrong.push(`${name}, ${when}: la barra pasa de ${first.top} a ${now.top}`); };
    same(first, 'al abrir'); if (first.bounce !== 'none') wrong.push(`${name}: la página rebota`);
    await swipe(p, low, high); const mid = await look(p); same(mid, 'al bajar'); if (!walking && !mid.inner) wrong.push(`${name}: el contenido no se desliza`); await swipe(p, low, high, 14); const end = await look(p); same(end, 'al final'); if (!walking && (end.left > 1 || end.end > end.top)) wrong.push(`${name}: no se llega al final o la barra lo tapa (faltan ${end.left} px)`); await swipe(p, high, low, 15); same(await look(p), 'al volver arriba');
    await p.setViewportSize(SIZES.iphone); await p.clock.runFor(200); const full = await look(p); if (full.bar !== 0 || full.page.some(Boolean)) wrong.push(`${name}: descolocada en pantalla completa`); await p.context().close();
  }
  assert.deepEqual(wrong, []);
});
test('no se puede ampliar la página, ni con los dedos ni al escribir', async () => {
  const p = await open('ajustes', { size: 'bluefy', hasTouch: true, isMobile: true }), c = await p.context().newCDPSession(p), scale = () => p.evaluate(() => window.visualViewport.scale);
  const touch = (type, points) => c.send('Input.dispatchTouchEvent', { type, touchPoints: points }), two = d => [{ x: 190 - d, y: 300, id: 1 }, { x: 190 + d, y: 300, id: 2 }];
  await touch('touchStart', two(20)); for (let d = 30; d <= 150; d += 10) await touch('touchMove', two(d)); await touch('touchEnd', []); await sleep(200); assert.equal(await scale(), 1, 'al separar los dedos');
  for (let n = 0; n < 2; n++) { await touch('touchStart', [{ x: 190, y: 120, id: 1 }]); await touch('touchEnd', []); } await sleep(400); assert.equal(await scale(), 1, 'con dos toques');
  // Safari amplía solo al entrar en un campo con letra de menos de 16 px.
  const small = await p.evaluate(() => [...document.querySelectorAll('input:not([type=range], [type=checkbox], [type=radio]), textarea')].map(x => [x.getAttribute('aria-label') ?? x.id, parseFloat(getComputedStyle(x).fontSize)]).filter(x => x[1] < 16)); assert.deepEqual(small, []);
  assert.match(await p.evaluate(() => document.querySelector('meta[name=viewport]').content), /maximum-scale=1,user-scalable=no/); assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).touchAction), 'pan-x pan-y'); await p.context().close();
});
test('en Hoy, los pasos del día van justo debajo de Empezar; en el ordenador, al lado', async () => {
  const at = p => p.evaluate(() => { const box = e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }, title = t => box([...document.querySelectorAll('h2')].find(x => x.textContent === t).parentElement); return { start: box(document.querySelector('[data-testid=empezar]')), today: title('Hoy llevas'), steps: box(document.querySelector('[data-testid=objetivo] b')), week: title('Esta semana'), plan: box(document.querySelector('[data-testid=plan]')), end: box(document.querySelector('main')).bottom }; });
  const idle = await open('hoy', { size: 'iphone' }), seen = await at(idle); assert.ok(seen.steps.bottom <= seen.end, 'sin conectar y a pantalla completa, la cifra se ve al abrir'); await idle.context().close();
  for (const size of ['iphone', 'pequeno']) { const p = await open('hoy-conectada', { size }), o = await at(p); assert.ok(o.today.top > o.start.bottom && o.today.top - o.start.bottom < 130, `${size}: a ${o.today.top - o.start.bottom} px de Empezar`); assert.ok(o.plan.top > o.today.bottom && o.week.top > o.plan.bottom, `${size}: orden`); await p.context().close(); }
  const p = await open('hoy-conectada', { size: 'escritorio' }), o = await at(p); assert.ok(o.today.left > o.start.right && o.today.top < o.start.top, 'al lado'); assert.ok(o.week.left === o.today.left && o.week.top - o.today.bottom < 60, `la semana, justo debajo: a ${o.week.top - o.today.bottom} px`); assert.ok(o.plan.left === o.start.left && o.plan.top > o.start.bottom, 'los ajustes, debajo de Empezar'); await p.context().close();
});
test('ir a otra pantalla empieza siempre por arriba', async () => { const p = await open('hoy', { size: 'bluefy' }), main = () => p.evaluate(() => document.querySelector('main').scrollTop); await p.evaluate(() => { document.querySelector('main').scrollTop = 600; }); await tap(p, '[data-testid=plan] button'); await p.clock.runFor(100); await p.evaluate(() => { document.querySelector('main').scrollTop = 900; [...document.querySelectorAll('button')].find(x => x.textContent.startsWith('Intervalos')).click(); }); await p.clock.runFor(100); assert.equal(await main(), 0); await tap(p, 'ir-data'); await p.clock.runFor(100); assert.equal(await main(), 0); await p.context().close(); });
test('tocar una barra enseña sus ajustes sin mover nada, y desplazar la página no elige', async () => {
  const wrong = [];
  for (const [name, size] of [['hoy', 'iphone'], ['hoy', 'pequeno'], ['trabajar-2-horas', 'iphone'], ['ruta', 'iphone'], ['sesion', 'iphone'], ['hoy', 'escritorio']]) {
    const p = await open(name, { size, hasTouch: size !== 'escritorio' }), told = () => p.locator('[data-testid=ajustes-tramo]').first().textContent(), where = () => p.evaluate(() => [...document.querySelectorAll('h2, dl, button')].map(e => Math.round(e.getBoundingClientRect().top)).join());
    const before = await where(), box = await p.locator('[data-testid=elegible]').first().boundingBox(), y = box.y + box.height - 12; if (!/^(Lo más duro|La rampa más dura|Todo en llano)/.test(await told())) wrong.push(`${name}: no explica qué hacer`);
    if (size !== 'escritorio') { await swipe(p, y, y - 120); if (!/^(Lo más duro|La rampa más dura|Todo en llano)/.test(await told())) wrong.push(`${name}: desplazar la página elige una barra`); await p.evaluate(() => { document.querySelector('main').scrollTop = 0; }); }
    const seen = new Set(); for (const f of [.1, .5, .9]) { if (size === 'escritorio') await p.mouse.click(box.x + box.width * f, y); else await p.touchscreen.tap(box.x + box.width * f, y); await p.clock.runFor(50); seen.add(await told()); if (await where() !== before) wrong.push(`${name}, ${size}: algo se mueve al elegir`); }
    if (seen.size !== 3 || [...seen].some(x => !/km\/h y \d+ %|Bajada quitada/.test(x))) wrong.push(`${name}, ${size}: ${[...seen].join(' | ')}`); wrong.push(...(await faults(p)).map(x => `${name}, ${size}: ${x}`)); await p.context().close();
  }
  assert.deepEqual(wrong, []);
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
