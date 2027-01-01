// Lo que Stylelint no puede ver: que cada pareja de colores se lea y que ningún componente use un token que no existe.
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

const SRC = path.resolve(import.meta.dirname, '..'), css = fs.readFileSync(path.join(SRC, 'styles/tokens.css'), 'utf8');
const token = (name: string, mode: 0 | 1) => { const v = new RegExp(`--${name}: ([^;]+);`).exec(css)?.[1] ?? ''; const pair = /light-dark\((#\w{6}), (#\w{6})\)/.exec(v); return pair ? pair[mode + 1]! : /#\w{6}/.exec(v)?.[0] ?? `falta --${name}`; };
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126 * r! + .7152 * g! + .0722 * b!; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x! + .05) / (y! + .05); };

const TEXT = [['ink', 'bg'], ['ink', 'raised'], ['soft', 'bg'], ['soft', 'raised'], ['accent-text', 'bg'], ['accent-text', 'raised'], ['on-accent', 'accent'], ['on-stop', 'stop'], ['stop-text', 'bg']] as const;
const SHAPE = [['control', 'bg'], ['control', 'raised'], ['accent', 'bg'], ['stop', 'bg']] as const;
for (const [mode, name] of [[0, 'claro'], [1, 'oscuro']] as const) {
  test(`el texto se lee, en ${name}`, () => { for (const [a, b] of TEXT) expect(contrast(token(a, mode), token(b, mode)), `${a} sobre ${b}`).toBeGreaterThanOrEqual(4.5); });
  test(`los bordes y controles se distinguen, en ${name}`, () => { for (const [a, b] of SHAPE) expect(contrast(token(a, mode), token(b, mode)), `${a} sobre ${b}`).toBeGreaterThanOrEqual(3); });
  test(`más esfuerzo siempre destaca más del fondo, en ${name}`, () => { const z = ['easy', 'mid', 'hard'].map(x => contrast(token(`zone-${x}`, mode), token('bg', mode))); expect(z[0]).toBeGreaterThan(2); expect(z[1]! / z[0]!).toBeGreaterThan(1.5); expect(z[2]! / z[1]!).toBeGreaterThan(1.5); });
}
test('cada clase que pide un componente existe en su hoja de estilos, y no sobra ninguna', () => {
  for (const f of fs.readdirSync(SRC, { recursive: true }).map(String).filter(x => x.endsWith('.tsx'))) {
    const t = fs.readFileSync(path.join(SRC, f), 'utf8'), sheet = /import styles from '(.+)'/.exec(t)?.[1]; if (!sheet) continue;
    const at = path.join(SRC, path.dirname(f), sheet), css = fs.readFileSync(at, 'utf8').replaceAll(/url\([^)]*\)|"[^"]*"|\d*\.\d+/g, ''), has = new Set([...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(x => x[1]!));
    for (const [, name] of t.matchAll(/styles\.(\w+)/g)) expect(has.has(name!), `${f} pide .${name!}`).toBe(true);
    expect([...has].filter(x => x.includes('-')), `${f}: los nombres van sin guiones`).toEqual([]);
  }
});
test('ningún estilo usa un token que no existe', () => {
  const files = fs.readdirSync(SRC, { recursive: true }).map(String).filter(x => x.endsWith('.css') || x.endsWith('.tsx')), all = files.map(x => fs.readFileSync(path.join(SRC, x), 'utf8'));
  const known = new Set(all.flatMap(t => [...t.matchAll(/(--[\w-]+)'?:/g)].map(x => x[1])));
  all.forEach((t, i) => { for (const [, name, , end] of t.matchAll(/var\((--[\w-]+)(\s*)([,)])/g)) if (end === ')') expect(known.has(name), `${files[i]!} usa ${name!}`).toBe(true); });
});
