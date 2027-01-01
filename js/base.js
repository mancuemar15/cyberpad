// Lo básico que usan los demás: límites de la cinta, números en español y atajos para la página.
export const LIMIT = { kmh: [1, 6], inc: [0, 14] };               // CyberPad for Office: nada de lo que hace la web se sale de aquí
export const clamp = (x, [a, b]) => Math.min(b, Math.max(a, x));
export const $ = id => document.getElementById(id);
export const say = t => { $('msg').textContent = t; };
export const dec = (x, n) => x.toLocaleString('es-ES', { minimumFractionDigits: n, maximumFractionDigits: n });
export const num = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
export const clock = s => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
};
export const wait = ms => new Promise(r => setTimeout(r, ms));
export function row(tag, a, b) { const e = document.createElement(tag); for (const x of [a, b]) e.append(Object.assign(document.createElement('span'), { textContent: x })); return e; }
