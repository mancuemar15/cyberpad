// Capturas de la web compilada, en todas las pantallas y estados, en iPhone y escritorio, en claro y oscuro.
//   npm run build && node sim/capturas.js <carpeta> [filtro]      TAMANOS=iphone,escritorio
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { STATES, visit } from './momentos.js';
import { serve } from './servidor.js';

const [out = 'capturas', only = ''] = process.argv.slice(2), sizes = (process.env.TAMANOS || 'iphone,escritorio').split(',');
const srv = await serve(), url = `http://localhost:${srv.address().port}/`, browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
fs.mkdirSync(out, { recursive: true });
const jobs = sizes.flatMap(size => ['light', 'dark'].flatMap(mode => Object.keys(STATES).map(name => [`${name}-${size}-${mode === 'light' ? 'claro' : 'oscuro'}`, size, mode, name]))).filter(x => x[0].includes(only));
let bad = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = jobs.shift());) {
    const [id, size, colorScheme, name] = job;
    try {
      const p = await visit(browser, url, name, { size, colorScheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      await p.screenshot({ path: path.join(out, `${id}.png`) }); for (const e of p.errors) { bad++; console.error(`${id}: ${e}`); } await p.context().close();
    } catch (e) { bad++; console.error(`${id}: ${e.message.split('\n')[0]}`); }
  }
}));
await browser.close(); srv.close(); process.exitCode = bad ? 1 : 0;
