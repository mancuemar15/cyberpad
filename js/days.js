// Registro por días.
import { kcalMin } from './plan.js';
import { S } from './state.js';
import { keep, me, savedAt } from './store.js';

// La cinta pone sus contadores a cero al pararse o apagarse. Aquí se suma solo lo nuevo de cada mensaje, y lo último visto
// se guarda: así, al recargar o tras un corte, también cuenta lo que se caminó mientras no había conexión.
export const dayKey = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
export const EMPTY = { s: 0, km: 0, steps: 0, up: 0, k: 0 };
export function addDay(x, sign = 1, key = dayKey()) {
  const o = me.days[key] = { ...EMPTY, ...me.days[key] };
  for (const f in EMPTY) o[f] = Math.max(0, o[f] + sign * (x[f] || 0));
  if (x.s || x.km || x.steps) mark('days', `${me.dev}/${key}`);
}

// Pendiente de subir a la base de datos. since apunta lo que cambia mientras hay una subida en curso.
export const out = { log: new Set(), days: new Set(), routes: new Set() }, since = { log: new Set(), days: new Set(), routes: new Set() };
export function mark(kind, id) { out[kind].add(id); since[kind].add(id); S.dirty = true; }
export function markAll() {
  for (const x of me.log) mark('log', x.d);
  for (const id in me.routes) mark('routes', id);
  for (const [id, days] of Object.entries({ ...me.far, [me.dev]: me.days })) for (const k in days) mark('days', `${id}/${k}`);
}

// Un día suma lo de todos los aparatos. Dos registros idénticos son la misma caminata, copiada de uno a otro.
export function dayOf(key) {
  const o = { ...EMPTY }, seen = new Set();
  for (const days of [me.days, ...Object.values(me.far)]) {
    const x = days[key], id = x && `${x.s}|${x.km}|${x.up}`;
    if (x && !seen.has(id)) { seen.add(id); for (const f in EMPTY) o[f] += x[f]; }
  }
  return o;
}
export const dayKeys = () => [...new Set([me.days, ...Object.values(me.far)].flatMap(Object.keys))].sort().reverse();
export function ledger() {
  if (Date.now() < S.hold) return;
  S.counted = true;
  const now = { s: S.live.s || 0, m: S.live.m || 0, n: S.live.steps || 0, c: S.live.kcal || 0, at: Date.now() }, b = me.belt, on = S.live.kmh > 0;
  const same = b && now.at - b.at < 12 * 36e5 && now.s >= b.s && now.m >= b.m && now.n >= b.n;   // los contadores siguen donde estaban
  const from = same ? b : on ? { s: 0, m: 0, n: 0, c: 0 } : now;    // si empezaron de cero, todo es nuevo; si está quieta, solo se toma nota
  const sec = now.s - from.s, m = now.m - from.m, n = now.n - from.n, inc = S.live.inc || 0;
  if (S.run && !S.run.over) { if (S.run.loose) { addDay(S.run.loose, -1); S.run.loose = null; } S.run.steps += n; S.run.counts ||= now.n > 0; }
  addDay({ s: sec, km: m / 1000, steps: n, up: m * Math.sin(Math.atan(inc / 100)), k: me.kg ? kcalMin(S.live.kmh || 0, inc, me.kg) * sec / 60 : Math.max(0, now.c - from.c) });
  me.belt = now;
  if (now.at - savedAt > 4000) keep();
}
