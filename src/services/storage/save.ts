// Único sitio que escribe en el aparato. localStorage tiene la copia de trabajo, para no depender de internet.
import type { Day } from '../../domain/days.ts';
import { add, FIELDS } from '../../domain/days.ts';
import { dayKey } from '../../domain/format.ts';
import type { Merged, Pending } from '../../domain/merge.ts';
import type { Me } from '../../domain/saved.ts';
import { allDays, isObj, isPaces, restore, SETTINGS, settingsOf } from '../../domain/saved.ts';
import type { Run } from '../workout/state.ts';
import { runs } from '../workout/state.ts';
import type { Trouble } from './state.ts';
import { me, NOTHING, storage } from './state.ts';

export const KEY = 'cyberpad.plan', BROKEN = `${KEY}.roto`;
let was = settingsOf(me()), savedAt = 0, raw: string | null = null;
export const lastRaw = () => raw, sinceSaved = () => Date.now() - savedAt;

// Avisa a la cuenta de que hay algo que subir, y en cuánto tiempo conviene hacerlo.
let notify = (_ms: number) => {};
export const whenChanged = (f: typeof notify) => { notify = f; };
export const soon = (ms: number) => { notify(ms); };

export const patch = (x: Partial<Me>) => { storage.setState(s => ({ me: { ...s.me, ...x } })); };
export const change = (x: Partial<Me>) => { patch(x); keep(); };
export const trouble = (kind: Trouble, text = '') => { if ((storage.getState().troubles[kind] ?? '') !== text) storage.setState(s => ({ troubles: { ...s.troubles, [kind]: text } })); };

// Pendiente de subir a la base de datos. marked apunta lo que cambia mientras hay una subida en curso.
type Kind = keyof Pending;
export const marked = { log: new Set<number>(), days: new Set<string>(), routes: new Set<string>() };
export function mark<K extends Kind>(kind: K, ...ids: Parameters<Pending[K]['has']>[0][]) {
  for (const id of ids) (marked[kind] as Set<unknown>).add(id);
  storage.setState(s => ({ pending: { ...s.pending, [kind]: new Set([...s.pending[kind], ...ids]) } }));
}
export function markAll() {
  const now = me();
  mark('log', ...now.log.map(x => x.d)); mark('routes', ...Object.keys(now.routes));
  mark('days', ...Object.entries(allDays(now)).flatMap(([id, days]) => Object.keys(days).map(k => `${id}/${k}`)));
}

export function addDay(x: Partial<Day>, sign: 1 | -1 = 1) {
  const now = me(), key = dayKey();
  patch({ days: add(now.days, key, x, sign) });
  if (x.s || x.km || x.steps) mark('days', `${now.dev}/${key}`);
}

export function apply({ me: next, taken }: Merged) {
  for (const f of taken) Object.assign(was, { [f]: next[f] });   // lo que llega de fuera no cuenta como cambiado aquí
  storage.setState({ me: next });
}

export function keep() {
  const s = storage.getState(); if (!s.mine) return;
  const changed = SETTINGS.filter(f => s.me[f] !== was[f]);
  if (changed.length) { patch({ at: { ...s.me.at, ...Object.fromEntries(changed.map(f => [f, Math.max(Date.now(), s.me.at[f] + 1)])) } }); was = settingsOf(s.me); notify(5000); }
  savedAt = Date.now();
  const { log, days, routes } = s.pending;
  try { localStorage.setItem(KEY, JSON.stringify({ ...me(), run: runs.getState().run, out: { log: [...log], days: [...days], routes: [...routes] } })); trouble('save'); }
  catch { trouble('save', 'No se han podido guardar los datos en este aparato. Cópialos en Ajustes antes de cerrar la página.'); }
}

const deviceName = () => ['iPhone', 'iPad', 'Android', 'Windows', 'Mac', 'Linux'].find(x => navigator.userAgent.includes(x)) ?? 'Otro aparato';
const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(36).padStart(2, '0')).join('');

// Había una sesión en marcha al recargar.
function resume(x: unknown): Run | null {
  if (!isObj(x) || !isObj(x.work) || !Array.isArray(x.work.t) || !x.work.t.every(Array.isArray) || typeof x.el !== 'number' || !Number.isFinite(x.el)) return null;
  const run = { ...x as unknown as Run, seg: -1, still: 0, since: 0, p: isPaces(x.p) ? x.p : [] }, gap = Date.now() - run.last;
  if (gap > 3 * 36e5) run.over = true;                     // se quedó abierta: solo falta valorarla
  else if (gap > 5 * 6e4) run.paused = true;
  if (gap > 5 * 6e4 || run.paused || run.idle) run.last = Date.now();
  return run;
}

// Lee lo guardado. Hay que llamarla antes que a nada.
export function load() {
  let o: Record<string, unknown> = {};
  try { raw = localStorage.getItem(KEY); } catch { /* sin permiso para leer: se empieza de cero */ }
  try { if (raw) { const x: unknown = JSON.parse(raw); if (!isObj(x)) throw new Error('no es un objeto'); o = x; } }
  catch {                                                  // ilegible: se aparta en vez de pisarlo
    try { localStorage.setItem(BROKEN, raw ?? ''); } catch { /* no cabe */ }
    trouble('broken', 'Los datos guardados en este aparato estaban dañados y he empezado de cero. Los he apartado: puedes copiarlos en Ajustes.');
  }
  const now = restore(o, newId()); let broken: string | null = null; try { broken = localStorage.getItem(BROKEN); } catch { /* nada apartado */ }
  storage.setState({ me: { ...now, names: { ...now.names, [now.dev]: deviceName() } }, pending: NOTHING, broken }); was = settingsOf(now);
  runs.setState({ run: resume(o.run) });
  if (isObj(o.out)) for (const k of ['log', 'days', 'routes'] as const) { const ids = o.out[k]; if (Array.isArray(ids)) mark(k, ...ids as never[]); } else markAll();   // guardado antes de haber base de datos: está todo por subir
  if (o.days === undefined && now.log.length) mark('days', ...Object.keys(now.days).map(k => `${now.dev}/${k}`));
}

export function init() {
  addEventListener('pagehide', keep);
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  navigator.storage?.persist?.().catch(() => false);
}
export const isEmpty = (d: Partial<Day>) => FIELDS.every(f => !d[f]);
