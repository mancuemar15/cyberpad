// Junta index.html con su estilo y su código en un solo archivo, dentro de dist. Así cada versión se publica entera o nada:
// el navegador no puede mezclar archivos de dos versiones distintas.
import { build } from 'esbuild';
import fs from 'node:fs';

const bundle = async (file, opt) => (await build({ entryPoints: [file], bundle: true, write: false, charset: 'utf8', target: ['safari16', 'chrome110'], ...opt })).outputFiles[0].text.trim();
const html = fs.readFileSync('index.html', 'utf8'), put = (text, tag, by) => { if (text.split(tag).length !== 2) throw new Error(`Falta en index.html: ${tag}`); return text.replace(tag, () => by); };
const css = await bundle('css/app.css'), js = (await bundle('js/main.js', { format: 'esm' })).replaceAll('</script', '<\\/script');

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist');
fs.writeFileSync('dist/index.html', put(put(html, '<link rel="stylesheet" href="css/app.css">', `<style>\n${css}\n</style>`), '<script type="module" src="js/main.js"></script>', `<script type="module">\n${js}\n</script>`));
for (const x of ['sw.js', 'manifest.webmanifest', 'icons', '.nojekyll']) fs.cpSync(x, `dist/${x}`, { recursive: true });
console.log(`dist/index.html: ${Math.round(fs.statSync('dist/index.html').size / 1024)} KB`);
