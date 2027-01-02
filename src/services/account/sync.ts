// Cuenta y base de datos. Ella es la que manda; aquí queda una copia para seguir caminando sin internet. Se sube solo lo nuevo y se baja
// solo lo que este aparato no ha visto. Juntar lo de varios aparatos lo hace cyberpad_sincronizar(), en supabase/migrations.
import type { Day } from '../../domain/days.ts';
import { FIELDS } from '../../domain/days.ts';
import { dayKey, isDay } from '../../domain/format.ts';
import { merge } from '../../domain/merge.ts';
import type { Setting } from '../../domain/saved.ts';
import { allDays, clean, isId, isObj, isText, isTime, SETTINGS } from '../../domain/saved.ts';
import { isCounting } from '../belt/ledger.ts';
import { belt } from '../belt/state.ts';
import { apply, keep, KEY, markAll, marked, patch, trouble, whenChanged } from '../storage/save.ts';
import { me, storage } from '../storage/state.ts';
import { runs } from '../workout/state.ts';
import type { Answer } from './api.ts';
import { ask, Failure, refused } from './api.ts';
import { dropKey, listKeys, makeKey, readKey } from './passkey.ts';
import type { Account } from './state.ts';
import { accounts } from './state.ts';

const ACCOUNT = 'cyberpad.cuenta';
// Cómo se llama cada ajuste en la base de datos.
const NAMES: Record<Setting, string> = { i: 'sesion_del_plan', off: 'dureza', steep: 'dureza_dias_duros', marks: 'marcas', trip: 'viaje', seed: 'recorrido', kg: 'peso', snd: 'voz', bip: 'pitido', auto: 'automatico_al_entrenar', autod: 'automatico_al_trabajar', r: 'ruta', pace: 'ritmo', eff: 'esfuerzo', d: 'tarea', min: 'minutos', h: 'cuesta_maxima', mix: 'forma' };
let job: Promise<string> | null = null, repeat = false, later = 0, dirty = false;

const who = () => accounts.getState().account, tell = (message: string) => { accounts.setState({ message }); };
export const isIn = () => !!who();

function admit(o: Record<string, unknown>, email: string) {
  const account: Account = { email, access: String(o.access_token), refresh: String(o.refresh_token), until: Date.now() + (Number(o.expires_in) - 60) * 1000 };
  accounts.setState({ account }); try { localStorage.setItem(ACCOUNT, JSON.stringify(account)); } catch { /* habrá que entrar otra vez */ }
  return account.access;
}
function expel() { accounts.setState({ account: null, keys: null }); try { localStorage.removeItem(ACCOUNT); } catch { /* ya no estaba */ } }

// El pase dura una hora; con el de renovación se pide otro.
async function ticket(renew = false) {
  const now = who(); if (!now) throw new Failure('');
  if (!renew && Date.now() < now.until) return now.access;
  const r = await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: now.refresh });
  if (who() !== now) throw new Failure('');
  if (r.status === 200 && r.o?.refresh_token) return admit(r.o, now.email);
  if (r.status === 429 || r.status >= 500 || r.status < 400) throw refused(r);
  expel(); throw new Failure('Tu cuenta se ha cerrado en este aparato. Vuelve a entrar en Ajustes y se subirá lo pendiente.', true);
}

const plain = (x: string) => x.replace(/[\0\p{Cs}]/gu, '');   // caracteres sueltos que Postgres no admite
function dayOut(id: string, k: string): Day | undefined {  // lo que aún se puede descartar no sale de aquí: en la base de datos los días solo crecen
  const now = me(), x = allDays(now)[id]?.[k], loose = runs.getState().run?.loose;
  return x && loose && id === now.dev && k === dayKey() ? Object.fromEntries(FIELDS.map(f => [f, Math.max(0, x[f] - loose[f])])) as unknown as Day : x;
}
// Lo que se sube.
function changes() {
  const now = me(), { pending } = storage.getState(), dias: Record<string, Record<string, Day>> = {}, ajustes: Record<string, { v: unknown; at: number }> = {};
  for (const x of pending.days) { const [id = '', k = ''] = x.split('/'), o = isId(id) && isDay(k) ? dayOut(id, k) : undefined; if (o) (dias[id] ??= {})[k] = o; }
  for (const f of SETTINGS) { const v = now[f]; if (v !== null) ajustes[NAMES[f]] = { v: isText(v) ? plain(v) : v, at: now.at[f] }; }
  if (now.belt) ajustes.cinta = { v: now.belt, at: Math.round(now.belt.at) };
  const sesiones = now.log.filter(x => pending.log.has(x.d)).map(x => Object.fromEntries(Object.entries(x).map(([f, v]: [string, unknown]) => [f, isText(v) ? plain(v) : v])));
  const rutas = Object.fromEntries([...pending.routes].flatMap(id => { const x = now.routes[id]; return x ? [[id, { at: x.at, v: x.v && { ...x.v, n: plain(x.v.n) } }]] : []; }));
  return { cambios: { aparato: now.dev, aparatos: now.names, ajustes, dias, sesiones, rutas }, desde: now.rev };
}
// Lo que baja, con la misma forma que lo guardado.
function received(o: Record<string, unknown>) {
  const ajustes = isObj(o.ajustes) ? o.ajustes : {}, at: Record<string, unknown> = {}, got: Record<string, unknown> = { at, by: o.dias, names: o.aparatos, log: o.sesiones, routes: o.rutas, belt: isObj(ajustes.cinta) ? ajustes.cinta.v : undefined };
  for (const f of SETTINGS) { const x = ajustes[NAMES[f]]; if (isObj(x)) { got[f] = x.v; at[f] = x.at; } }
  return clean(got, me().dev);
}
function uploaded(routes: boolean) {                       // routes: una base de datos sin la última migración no sabe de rutas
  storage.setState(({ pending: p }) => ({ pending: { log: new Set([...p.log].filter(x => marked.log.has(x))), days: new Set([...p.days].filter(x => marked.days.has(x))), routes: routes ? new Set([...p.routes].filter(x => marked.routes.has(x))) : p.routes } }));
}

const SYNC = '/rest/v1/rpc/cyberpad_sincronizar';
async function pass() {
  for (let n = 0; n < 2; n++) {
    for (const k of ['log', 'days', 'routes'] as const) marked[k].clear();
    dirty = false; const email = who()?.email, body = changes(); let r: Answer;
    try {
      r = await ask(SYNC, body, await ticket()); if (r.status === 401) r = await ask(SYNC, body, await ticket(true));
      if (r.status !== 200 || !isTime(r.o?.rev)) throw refused(r);
    } catch (e) { dirty = true; throw e; }
    if (who()?.email !== email) return;
    const o = r.o as Record<string, unknown> & { rev: number }, now = me(), origin = isText(o.origen) ? o.origen : '', other = now.origin && origin !== now.origin || o.rev < now.rev;   // base de datos nueva o restaurada: se le vuelve a dar todo
    patch({ origin }); if (other) { patch({ rev: 0 }); markAll(); continue; }
    uploaded(isObj(o.rutas));
    const m = merge(me(), received(o), context(true)); apply(m); if (m.all) patch({ rev: o.rev });
    keep(); return;
  }
}
const context = (truth: boolean) => ({ truth, pending: storage.getState().pending, running: !!runs.getState().run, counting: belt.getState().linked && isCounting() });

// Una copia pegada a mano se suma a lo que hay.
export function join(copy: Record<string, unknown>) { apply(merge(me(), clean(copy, me().dev), context(false))); markAll(); keep(); soon(0); }

// Devuelve el motivo si no se ha podido, o nada si ha ido bien.
export function sync(): Promise<string> {
  clearTimeout(later);
  if (!who() || !storage.getState().mine) return Promise.resolve('');
  if (job) { repeat = true; return job; }
  accounts.setState({ doing: 'saving', message: 'Guardando…' });
  job = pass().then(() => { accounts.setState({ syncedAt: Date.now() }); trouble('cloud'); return ''; }, (e: unknown) => {
    const { message, hard } = e instanceof Failure ? e : new Failure(String(e)); trouble('cloud', hard ? `Tus datos no se están guardando en la base de datos. ${message}` : ''); return message;
  }).then(message => { job = null; accounts.setState(s => ({ doing: s.doing === 'saving' ? null : s.doing, message, now: Date.now() })); if (repeat) { repeat = false; soon(1000); } return message; });
  return job;
}
export function soon(ms: number) { dirty = true; clearTimeout(later); later = window.setTimeout(() => void sync(), ms); }

async function entering(text: string, f: () => Promise<void>) {
  accounts.setState({ doing: 'entering', message: text });
  try { await f(); } catch (e) { tell(e instanceof Error ? e.message : String(e)); }
  accounts.setState({ doing: null });
}
export const enter = (email: string, password: string) => entering('Entrando…', async () => {
  const r = await ask('/auth/v1/token?grant_type=password', { email, password });
  if (r.status === 200 && r.o?.refresh_token) { admit(r.o, email); await sync(); }
  else if (r.o?.error_code === 'email_not_confirmed') tell('Falta confirmar ese correo. Puedes hacerlo en Authentication, en el panel de Supabase.');
  else if (r.status === 400 || r.status === 422) tell('El correo o la contraseña no son correctos.');
  else throw r.status === 429 ? new Failure('Demasiados intentos. Espera un poco y prueba otra vez.') : refused(r);
});

// Claves de acceso: entrar con una, y crearlas, verlas y quitarlas ya dentro.
export const enterWithKey = () => entering('Esperando tu clave de acceso…', async () => { const r = await readKey(), user = r.o?.user; if (!r.o?.refresh_token) throw refused(r); admit(r.o, isObj(user) && isText(user.email) ? user.email : ''); await sync(); });
export async function loadKeys() { if (!who()) return; try { const keys = await listKeys(await ticket()); accounts.setState({ keys }); } catch { accounts.setState({ keys: [] }); } }   // sin conexión o sin activar: se ofrece crearla y, si falla, lo dice
export const createKey = () => entering('Esperando a tu aparato…', async () => { await makeKey(await ticket()); await loadKeys(); tell('Clave de acceso creada. Ya puedes entrar sin contraseña.'); });
export const removeKey = (id: string) => entering('Quitando…', async () => { await dropKey(id, await ticket()); await loadKeys(); tell('Clave de acceso quitada. Bórrala también en Contraseñas.'); });

// Al salir no queda nada aquí, así que antes tiene que estar todo arriba.
export async function leave() {
  const { linked, live } = belt.getState(); if (linked && (live.kmh ?? 0) > 0) { tell('Para la cinta antes de salir.'); return; }
  if (job) await job;
  const bad = await sync(), now = who(); if (!now) return;
  if (bad || Object.values(storage.getState().pending).some((x: ReadonlySet<unknown>) => x.size)) { tell(`Sigues dentro para no perder lo que falta por subir. ${bad}`); return; }
  await ask('/auth/v1/logout?scope=local', {}, now.access).catch(() => null);
  storage.setState({ mine: false }); expel(); try { localStorage.removeItem(KEY); } catch { /* ya no estaba */ } location.reload();
}

export function init() {
  whenChanged(soon);
  try { const o: unknown = JSON.parse(localStorage.getItem(ACCOUNT) ?? 'null'); if (isObj(o) && o.refresh) accounts.setState({ account: o as unknown as Account }); } catch { /* habrá que entrar otra vez */ }
  try { localStorage.removeItem('cyberpad.github'); } catch { /* clave de la versión que compartía por GitHub */ }
  const idle = () => Date.now() - accounts.getState().syncedAt;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { if (idle() > 3e4) void sync(); return; }
    keep(); if (dirty && idle() > 12e4) void sync();
  });
  addEventListener('online', () => void sync());
  setInterval(() => { if (dirty || !document.hidden) void sync(); }, 6e5);
  setInterval(() => { accounts.setState({ now: Date.now() }); }, 3e4);
}
