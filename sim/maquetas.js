// Capturas de las maquetas: node sim/maquetas.js <carpeta> [filtro]. PALETAS=fucsia,azul para solo esas.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve } from './servidor.js';

const [out = 'capturas', only = ''] = process.argv.slice(2), PAGES = ['hoy', 'entreno', 'aviso', 'ajustar', 'sin-conexion', 'rutas', 'ruta', 'trabajar', 'datos', 'sesion', 'ajustes'];
const SIZES = { iphone: { width: 390, height: 844 }, bluefy: { width: 390, height: 664 }, pequeno: { width: 375, height: 560 }, escritorio: { width: 1280, height: 800 } };
const srv = await serve(), browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), jobs = []; fs.mkdirSync(out, { recursive: true });
const PALETTES = (process.env.PALETAS || 'fucsia,violeta,azul').split(',');
for (const c of PALETTES) for (const s in SIZES) for (const m of ['light', 'dark']) for (const q of [...PAGES, 'entreno&z=easy', 'entreno&z=mid']) { const id = `${c}-${q.replace('&z=', '-')}-${s}-${m === 'light' ? 'claro' : 'oscuro'}`; if (id.includes(only)) jobs.push([id, s, m, `${q}&c=${c}`]); }
await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) { const [id, s, m, name] = j, c = await browser.newContext({ viewport: SIZES[s], colorScheme: m, deviceScaleFactor: 2, locale: 'es-ES' }), p = await c.newPage(); p.on('pageerror', e => console.error(id, e.message)); await p.goto(`http://localhost:${srv.address().port}/docs/maquetas/index.html?p=${name}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `${id}.png`) });
  const stop = await p.evaluate(() => { const r = document.querySelector('.stop')?.getBoundingClientRect(); return r && (r.bottom > innerHeight || r.top < 0 || r.height < 72) ? `${Math.round(r.top)}-${Math.round(r.bottom)} de ${innerHeight}` : ''; }); if (stop) console.error(`${id}: Parar no cabe, ${stop}`);
  const clip = await p.evaluate(() => [...document.querySelectorAll('.view .figures, .view .fit, .view .ground')].some(e => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > document.querySelector('.view').getBoundingClientRect().bottom + 1)); if (clip) console.error(`${id}: algo se corta`);
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) console.error(`${id}: se sale ${wide} px`); await c.close(); } }));
await browser.close(); srv.close();
