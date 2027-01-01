// Capturas de las maquetas: node sim/maquetas.js <carpeta> [filtro]. PALETAS=senal,reloj para solo esas.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve } from './servidor.js';

const [out = 'capturas', only = ''] = process.argv.slice(2), PAGES = ['hoy', 'entreno', 'aviso', 'ajustar', 'pausa', 'sin-conexion', 'rutas', 'ruta', 'trabajar', 'datos', 'sesion', 'ajustes'];
const SIZES = { iphone: { width: 390, height: 844 }, bluefy: { width: 390, height: 664 }, pequeno: { width: 375, height: 560 }, escritorio: { width: 1280, height: 800 } };
const srv = await serve(), browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), jobs = []; fs.mkdirSync(out, { recursive: true });
const PALETTES = (process.env.PALETAS || 'senal,reloj,bosque').split(',');
for (const c of PALETTES) for (const s in SIZES) for (const m of ['light', 'dark']) for (const q of [...PAGES, 'entreno&z=easy', 'entreno&z=mid', 'datos&m=pasos', 'datos&m=pasos&x=1', 'entreno&x=1', 'pausa&x=1']) { const id = `${c}-${q.replace(/&\w=/g, '-')}-${s}-${m === 'light' ? 'claro' : 'oscuro'}`; if (id.includes(only)) jobs.push([id, s, m, `${q}&c=${c}`]); }
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) { const [id, s, m, name] = j, c = await browser.newContext({ viewport: SIZES[s], colorScheme: m, deviceScaleFactor: 2, locale: 'es-ES' }), p = await c.newPage(); p.on('pageerror', e => console.error(id, e.message)); await p.goto(`http://localhost:${srv.address().port}/docs/maquetas/index.html?p=${name}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `${id}.png`) });
  const stop = await p.evaluate(() => { const r = document.querySelector('.stop')?.getBoundingClientRect(); return r && (r.bottom > innerHeight || r.top < 0 || r.height < 72) ? `${Math.round(r.top)}-${Math.round(r.bottom)} de ${innerHeight}` : ''; }); if (stop) console.error(`${id}: Parar no cabe, ${stop}`);
  const clip = await p.evaluate(() => [...document.querySelectorAll('.view .figures, .view .fit, .view .ground')].some(e => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > document.querySelector('.view').getBoundingClientRect().bottom + 1)); if (clip) console.error(`${id}: algo se corta`);
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) console.error(`${id}: se sale ${wide} px`); await c.close(); } }));
// Nada se mueve mientras caminas: la posición y el tamaño de cada pieza tienen que ser iguales en todos los momentos y con cualquier número.
const MOMENTS = ['entreno&z=easy', 'entreno&z=mid', 'entreno&z=hard', 'entreno&z=top', 'entreno&pasos=0', 'entreno&pasos=999', 'entreno&pasos=1000', 'entreno&pasos=9999', 'entreno&pasos=10000', 'entreno&pasos=99999', 'entreno&x=1', 'aviso', 'ajustar', 'pausa', 'pausa&x=1', 'sin-conexion'];
const PARTS = { velocidad: '.xl', cuesta: '.pair p:nth-child(1)', tiempo: '.pair p:nth-child(2)', suelo: '.ground', parar: '.stop', controles: '.dock' };
for (const s in SIZES) {
  const c = await browser.newContext({ viewport: SIZES[s], locale: 'es-ES' }), p = await c.newPage(); let first = null, moved = 0;
  for (const m of MOMENTS) {
    await p.goto(`http://localhost:${srv.address().port}/docs/maquetas/index.html?c=${PALETTES[0]}&p=${m}`); await p.evaluate(() => document.fonts.ready);
    const now = await p.evaluate(parts => Object.fromEntries(Object.entries(parts).map(([k, q]) => { const e = document.querySelector(q), r = e.getBoundingClientRect(), b = e.querySelector('b'); return [k, [r.x, r.y, r.width, r.height, b && !/suelo|controles/.test(k) ? parseFloat(getComputedStyle(b).fontSize) : 0].map(v => Math.round(v * 10) / 10).join(' ')]; })), PARTS);
    const over = await p.evaluate(() => [...document.querySelectorAll('.pair b, .steps b, .facts dd, .xl b, .stepper b, .btn')].filter(e => { const r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect(), box = (e.closest('.pair p, .facts div, .steps, .xl, .stepper p, .btn')).getBoundingClientRect(); return w.right > box.right + 2 || w.left < box.left - 8; }).map(e => e.textContent)); if (over.length) { moved++; console.error(`${s}, ${m}: no cabe ${over.join(' | ')}`); }
    first ??= now; for (const k in PARTS) if (now[k] !== first[k]) { moved++; console.error(`${s}, ${m}: se mueve ${k}, de ${first[k]} a ${now[k]}`); }
  }
  console.log(`${s}: ${MOMENTS.length} momentos, ${moved ? `${moved} saltos` : 'nada se mueve y todo cabe'}`); await c.close();
}
await browser.close(); srv.close();
