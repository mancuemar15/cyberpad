// Números, duraciones y fechas en español.
export const dec = (x: number, n: number) => x.toLocaleString('es-ES', { minimumFractionDigits: n, maximumFractionDigits: n });
export const num = (x: number) => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
const two = (x: number) => String(x).padStart(2, '0');

export const clock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = two(s % 60);
  return h ? `${h}:${two(m)}:${r}` : `${m}:${r}`;
};
export const hours = (min: number) => {
  const all = Math.round(min), h = Math.floor(all / 60), m = all % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
};
export const remaining = (s: number) => { const m = Math.ceil(s / 60); return `${m === 1 ? 'Queda' : 'Quedan'} ${hours(m)}`; };

export const dayKey = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(two).join('-');
export const isDay = (k: string) => {
  if (!/^[12]\d{3}-\d\d-\d\d$/.test(k)) return false;
  const d = new Date(`${k}T00:00Z`); return !isNaN(+d) && d.toISOString().startsWith(k);
};
export const date = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('es-ES', o);
export const when = (ms: number) => {
  const d = new Date(ms), other = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', ...other && { year: 'numeric' }, hour: '2-digit', minute: '2-digit' });
};
export const stamp = (ms: number) => { const d = new Date(ms); return `${dayKey(d)} ${two(d.getHours())}:${two(d.getMinutes())}`; };
