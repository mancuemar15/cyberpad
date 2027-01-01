// Capturas de todas las pantallas y estados con la cinta simulada, en iPhone y escritorio, en claro y oscuro.
//   node sim/capturas.js <carpeta> [filtro]      WEB=<carpeta> elige qué versión de la web se fotografía
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { build } from '../js/plan.js';
import { sample } from './datos.js';
import { serve } from './servidor.js';

const [out = 'capturas', only = ''] = process.argv.slice(2), ROOT = path.resolve(process.env.WEB || '.');
const NOW = '2026-12-31T19:40:00', SIZES = { iphone: { width: 390, height: 844 }, escritorio: { width: 1280, height: 800 } };
const click = (p, s) => p.evaluate(s => document.querySelector(s)?.click(), s), tab = m => p => click(p, `#tabs [data-m=${m}]`);
const belt = (p, o) => p.evaluate(o => { Object.assign(window.belt, o); window.emit(); }, o);
// Sesión a medias: se recupera como tras una recarga, así que los números son creíbles desde el primer momento.
const running = (el, x = {}) => o => ({ ...o, run: { work: build(6, 0, 7), start: Date.parse(NOW) - el * 1000, p: [[0, 3, 0]], real: true, el, sec: el, km: el * .00115, up: el * .075, kcal: el * .118, steps: Math.round(el * 1.78), counts: true, loose: null, last: Date.parse(NOW), seg: -1, warned: -1, custom: false, i: 6, paused: false, ...x } });
const connect = async (p, kmh, inc) => { await belt(p, { kmh, goal: kmh, inc, goalInc: inc, s: 700, m: 760, n: 1210 }); await click(p, '#go'); await p.clock.runFor(1500); await belt(p, {}); await p.clock.runFor(1000); };

// nombre: [qué hay guardado, qué hacer]
const STATES = {
  'hoy': [o => o, async () => {}],
  'hoy-conectada': [o => o, p => connect(p, 0, 0)],
  'hoy-vacio': [() => null, async () => {}],
  'entreno': [running(640), p => connect(p, 3.5, 2)],
  'entreno-aviso': [running(772), p => connect(p, 3.5, 2)],
  'entreno-sin-conexion': [running(640), async p => { await connect(p, 3.5, 2); await p.evaluate(() => { window.belt.far = true; window.belt.cut(); }); await p.clock.runFor(1200); }],
  'entreno-pausa': [running(640, { paused: true }), p => connect(p, 0, 2)],
  'terminado': [running(2400, { over: true }), async () => {}],
  'rutas': [o => o, tab('route')],
  'ruta': [o => o, async p => { await tab('route')(p); await click(p, '#routes button'); }],
  'trabajar': [o => o, tab('desk')],
  'datos': [o => o, async p => { if (await p.$('#tabs [data-m=data]')) return tab('data')(p); await p.evaluate(() => { document.querySelector('#logbox').open = true; }); await p.clock.runFor(100); await p.evaluate(() => document.querySelector('#logbox').scrollIntoView()); }],
  'sesion': [o => o, async p => { if (await p.$('#tabs [data-m=data]')) await tab('data')(p); await p.evaluate(() => { document.querySelector('#logbox').open = true; }); await p.clock.runFor(100); await p.evaluate(() => { document.querySelector('.ses').open = true; document.querySelector('.ses').scrollIntoView(); }); await p.clock.runFor(100); }],
  'ajustes': [o => o, tab('more')],
};

const srv = await serve(0, ROOT), url = `http://localhost:${srv.address().port}/?panel=0`, browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
fs.mkdirSync(out, { recursive: true });
const jobs = []; for (const size in SIZES) for (const mode of ['light', 'dark']) for (const name in STATES) { const id = `${name}-${size}-${mode === 'light' ? 'claro' : 'oscuro'}`; if (id.includes(only)) jobs.push([id, size, mode, name]); }
let bad = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = jobs.shift());) {
    const [id, size, mode, name] = job, [state, act] = STATES[name], c = await browser.newContext({ viewport: SIZES[size], colorScheme: mode, deviceScaleFactor: 2, timezoneId: 'UTC', locale: 'es-ES', reducedMotion: 'reduce' }), p = await c.newPage();
    p.on('pageerror', e => { bad++; console.error(`${id}: ${e.message}`); });
    await p.clock.install({ time: new Date(`${NOW}Z`) }); const o = state(sample(Date.parse(`${NOW}Z`)));
    if (o) await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['cyberpad.plan', JSON.stringify(o, (k, v) => k === 'last' ? Date.parse(`${NOW}Z`) : v)]);
    await p.goto(url); await p.clock.runFor(1200); await act(p); await p.clock.runFor(300);
    await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(out, `${id}.png`) }); await c.close();
  }
}));
await browser.close(); srv.close(); process.exitCode = bad ? 1 : 0;
