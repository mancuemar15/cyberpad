// Dibuja los iconos PNG a partir de public/icons/icon.svg: node sim/iconos.js
import fs from 'node:fs';
import { chromium } from 'playwright';

const DIR = new URL('../public/icons/', import.meta.url), svg = fs.readFileSync(new URL('icon.svg', DIR), 'utf8'), square = svg.replace(/ rx="\d+"/, ''), browser = await chromium.launch();
// Android recorta los «maskable»: el dibujo va más pequeño. En los de borde recto las esquinas las redondea el sistema.
const ICONS = { 'icon-192.png': [192, svg], 'icon-512.png': [512, svg], 'apple-touch-icon.png': [180, square], 'maskable-512.png': [512, square.replace('translate(0 4)', 'translate(51 55) scale(.8)')] };
for (const [name, [size, art]] of Object.entries(ICONS)) { const p = await browser.newPage({ viewport: { width: size, height: size } }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`); await p.screenshot({ path: new URL(name, DIR).pathname, omitBackground: true }); await p.close(); }
await browser.close();
