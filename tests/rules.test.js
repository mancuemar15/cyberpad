// El sistema se defiende solo: usarlo mal tiene que fallar antes de llegar a la web. docs/adr/0007 y docs/adr/0009.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';

const ROOT = path.resolve(import.meta.dirname, '..'), eslint = new ESLint({ cwd: ROOT });
// Añade unas líneas a un archivo que ya existe, sin guardarlo, y devuelve las quejas nuevas.
async function code(file, line) { const [r] = await eslint.lintText(`${line}\n${fs.readFileSync(path.join(ROOT, file), 'utf8')}`, { filePath: path.join(ROOT, file) }); return r.messages.map(x => x.message).join('\n'); }
const style = async css => (await stylelint.lint({ code: css, codeFilename: path.join(ROOT, 'src/ui/Button/Button.module.css'), config: (await import('../stylelint.config.js')).default, cwd: ROOT })).results[0].warnings.map(x => x.text).join('\n');

describe('usar mal el sistema falla', () => {
  test('colores, tamaños y tiempos sueltos en una hoja de estilos', async () => {
    for (const x of ['color: #12613c', 'color: red', 'color: rgb(1 2 3)', 'padding: 12px', 'font-size: 1.2rem', 'transition: opacity .2s']) assert.match(await style(`.x { ${x}; }`), /tokens\.css/, x);
    assert.equal(await style('.x { padding: var(--s3); color: var(--ink); width: 100%; }'), '');
  });
  test('un estilo escrito en la pantalla', async () => { assert.match(await code('src/screens/App.tsx', "export const X = () => <p style={{ color: 'red' }} />;"), /vars\(\)/); });
  test('una pantalla que se salta los componentes', async () => { assert.match(await code('src/screens/App.tsx', "import { Button } from 'react-aria-components';"), /componentes de src\/ui/); });
  test('un componente que sabe de la cinta', async () => { assert.match(await code('src/ui/vars.ts', "import { halt } from '../services/belt/control.ts';"), /no saben de cintas/); });
  test('un servicio que dibuja, y un cálculo que llama a un servicio', async () => { assert.match(await code('src/services/install.ts', "import { App } from '../screens/App.tsx';"), /no saben de pantallas/); assert.match(await code('src/domain/limits.ts', "import { belt } from '../services/belt/state.ts';"), /cálculo puro/); });
});
test('las órdenes a la cinta salen de un solo archivo', () => {
  const files = fs.readdirSync(path.join(ROOT, 'src'), { recursive: true }).map(String).filter(x => /\.tsx?$/.test(x) && !/test/.test(x)), senders = files.filter(x => /writeValue/.test(fs.readFileSync(path.join(ROOT, 'src', x), 'utf8')));
  assert.deepEqual(senders, [path.join('services', 'belt', 'control.ts')]);
});
test('ningún enlace de la documentación está roto', () => {
  const slug = x => x.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replaceAll(' ', '-'), docs = ['README.md', 'AGENTS.md', 'DESIGN.md', ...fs.readdirSync(path.join(ROOT, 'docs'), { recursive: true }).map(x => path.join('docs', String(x))).filter(x => x.endsWith('.md'))], broken = [];
  for (const d of docs) for (const [, to] of fs.readFileSync(path.join(ROOT, d), 'utf8').matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:/.test(to)) continue; const [file, anchor] = to.split('#'), at = file ? path.join(ROOT, path.dirname(d), file) : path.join(ROOT, d);
    if (!fs.existsSync(at)) broken.push(`${d}: ${to}`); else if (anchor && ![...fs.readFileSync(at, 'utf8').matchAll(/^#+ (.+)$/gm)].some(x => slug(x[1]) === anchor)) broken.push(`${d}: no hay apartado ${to}`);
  }
  assert.deepEqual(broken, []);
});
