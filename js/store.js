// Lo guardado en este aparato, y el turno entre pestañas.
import { soon } from './account.js';
import { $ } from './base.js';
import { finish } from './bluetooth.js';
import { addDay, dayKey, EMPTY, mark, markAll, out } from './days.js';
import { isRoute } from './gpx.js';
import { DESK, EFFORT, GRADES, MINUTES, PACES, SHAPES } from './plan.js';
import { S } from './state.js';

/*FIN*/

// localStorage tiene la copia de trabajo, para no depender de internet. Lo que llega de fuera (lo guardado, una copia pegada o la base
// de datos) pasa siempre por clean().
export const KEY = 'cyberpad.plan', BROKEN = `${KEY}.roto`;
export const PREFS = { snd: true, d: 0, min: 30, h: 2, mix: 0, autod: true, bip: false, r: 'c1', pace: 1, eff: 0, auto: false };
export const START = { i: 0, off: 0, seed: 7, kg: 0, ...PREFS };  // ajustes, con la hora de su último cambio en me.at
export const int = (a, b) => x => Number.isInteger(x) && x >= a && x <= b, yes = x => typeof x === 'boolean', isText = x => typeof x === 'string';
const VALID = {
  i: int(0, 19), off: int(-3, 2), seed: int(0, 1e9), kg: x => x === 0 || Number.isFinite(x) && x >= 35 && x <= 250,
  snd: yes, d: int(0, DESK.length - 1), min: x => MINUTES.includes(x), h: int(0, GRADES.length - 1), mix: int(0, SHAPES.length - 1), autod: yes, bip: yes, r: isText, pace: int(0, PACES.length - 1), eff: int(...EFFORT), auto: yes,
};
export const isAmount = x => Number.isFinite(x) && x >= 0, isTime = x => Number.isInteger(x) && x >= 0 && x < 1e13;

// Una sesión: hora de guardarla (d) y de empezar (a), nombre, segundos, km, subida, pasos, kcal, cómo fue (r), ruta (id), si era trabajando,
// si llegó a la mitad, si fue dura, si los datos son de la cinta (m), en qué aparato se hizo (by) y cada cambio
// de ritmo (p): [segundo, km/h, % de cuesta].
const SESSION = {
  d: isTime, a: isTime, n: isText, s: isAmount, km: isAmount, up: isAmount, steps: isAmount, k: isAmount, r: int(-1, 1), id: isText, desk: yes, ok: yes, hard: yes, m: yes, by: x => isId(x),
  p: x => Array.isArray(x) && x.length <= 1000 && x.every(q => Array.isArray(q) && q.length === 3 && q.every(isAmount)),
};
export const isId = x => typeof x === 'string' && /^[a-z0-9]{6,16}$/.test(x), isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
export const isDay = k => { if (!/^[12]\d{3}-\d\d-\d\d$/.test(k)) return false; const d = new Date(`${k}T00:00Z`); return !isNaN(d) && d.toISOString().startsWith(k); };
const cleanDays = o => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, x]) => isDay(k) && isObj(x))
  .map(([k, x]) => [k, Object.fromEntries(Object.keys(EMPTY).map(f => [f, Number.isFinite(x[f]) ? Math.max(0, x[f]) : 0]))]));
export function clean(o, own) {                                   // own: aparato al que se apuntan los días si no dicen de cuál son
  const c = { at: {}, by: {}, names: {}, log: [], routes: {}, belt: null };
  for (const f in VALID) if (VALID[f](o[f])) c[f] = o[f];
  if (Array.isArray(o.log)) c.log = o.log.filter(x => isObj(x) && isTime(x.d) && isAmount(x.s)).map(x => Object.fromEntries(Object.entries(x).filter(([f, v]) => Object.hasOwn(SESSION, f) && SESSION[f](v)))).sort((a, b) => a.d - b.d);
  for (const [k, x] of Object.entries(isObj(o.by) ? o.by : { ...o.far, [isId(o.dev) ? o.dev : own]: o.days })) if (isId(k)) c.by[k] = cleanDays(x);
  for (const [k, x] of Object.entries(isObj(o.names) ? o.names : {})) if (isId(k) && isText(x)) c.names[k] = x.slice(0, 40);
  for (const [k, x] of Object.entries(isObj(o.routes) ? o.routes : {})) if (isId(k) && isObj(x) && isTime(x.at) && (x.v === null || isRoute(x.v))) c.routes[k] = { at: x.at, v: x.v };   // v vacío: ruta quitada
  if (isObj(o.belt) && ['s', 'm', 'n', 'c', 'at'].every(f => Number.isFinite(o.belt[f]))) { const { s, m, n, c: kc, at } = o.belt; c.belt = { s, m, n, c: kc, at }; }
  const last = c.log.filter(x => x.ok && !x.desk).pop()?.d || 0;   // datos anteriores a me.at: manda quien entrenó el último
  const own1 = f => f in c && c[f] !== START[f];           // elegido a propósito, no el valor de fábrica
  for (const f in START) c.at[f] = isTime(o.at?.[f]) ? o.at[f] : f === 'kg' ? (own1(f) ? last || 1 : 0) : f in PREFS ? Number(own1(f)) : last || Number(own1(f));
  return c;
}
const deviceName = () => ['iPhone', 'iPad', 'Android', 'Windows', 'Mac', 'Linux'].find(x => navigator.userAgent.includes(x)) || 'Otro aparato';
const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(36).padStart(2, '0')).join('');

// Avisos que no deben pasar desapercibidos. Se ve uno cada vez.
const alerts = {};
export function trouble(kind, text = '') { alerts[kind] = text; const x = Object.values(alerts).find(Boolean); $('alert').hidden = !x; if ($('alertmsg').textContent !== (x || '')) $('alertmsg').textContent = x || ''; }
export let me, raw = null, was, savedAt = 0;
export function keep() {
  if (!S.mine) return;
  for (const f in START) if (me[f] !== was[f]) { was[f] = me[f]; me.at[f] = Math.max(Date.now(), me.at[f] + 1); soon(5000); }
  savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ ...me, run: S.run, out: { log: [...out.log], days: [...out.days], routes: [...out.routes] } })); trouble('save'); }
  catch { trouble('save', 'No se han podido guardar los datos en este aparato. Cópialos en Ajustes antes de cerrar la página.'); }
}

// Lee lo guardado. Hay que llamarla antes que a nada.
export function load() {
  let o = {};
  try { raw = localStorage.getItem(KEY); } catch {}
  try { if (raw) o = JSON.parse(raw); if (!isObj(o)) throw 0; }
  catch {                                                  // ilegible: se aparta en vez de pisarlo
    o = {}; try { localStorage.setItem(BROKEN, raw); } catch {}
    trouble('broken', 'Los datos guardados en este aparato estaban dañados y he empezado de cero. Los he apartado: puedes copiarlos en Ajustes.');
  }
  const dev = isId(o.dev) ? o.dev : newId(), { by, ...c } = clean(o, dev), { [dev]: days = {}, ...far } = by;
  me = { ...START, ...c, dev, days, far, on: !!o.on, seen: !!o.seen, name: isText(o.name) ? o.name : '', rev: isTime(o.rev) ? o.rev : 0, origin: isText(o.origin) ? o.origin : '' };
  me.names[dev] = deviceName();
  if (!o.days) for (const x of me.log) addDay({ s: x.s, km: x.km, up: x.up, k: x.k, steps: x.steps }, 1, dayKey(new Date(x.d)));   // historial anterior al registro por días
  if (Array.isArray(o.run?.work?.t) && o.run.work.t.every(Array.isArray) && Number.isFinite(o.run.el)) {   // había una sesión en marcha al recargar
    S.run = { ...o.run, seg: -1, still: 0, since: 0, p: SESSION.p(o.run.p) ? o.run.p : [] };
    const gap = Date.now() - S.run.last;
    if (gap > 3 * 36e5) S.run.over = true;                   // se quedó abierta: solo falta valorarla
    else if (gap > 5 * 6e4) S.run.paused = true;
    if (gap > 5 * 6e4 || S.run.paused || S.run.idle) S.run.last = Date.now();
  }
  if (isObj(o.out)) { for (const k in out) if (Array.isArray(o.out[k])) for (const x of o.out[k]) mark(k, x); } else markAll();   // guardado antes de haber base de datos: está todo por subir
  was = { ...me };
  addEventListener('pagehide', () => keep());
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  try { navigator.storage?.persist?.().catch(() => {}); } catch {}
}

// Una sola pestaña a la vez: dos se pisarían los datos y la cinta. La segunda espera y, al cerrarse la primera, se carga con lo último.
let late;
export const claim = () => new Promise(ok => {
  const go = () => { clearTimeout(late); S.mine = true; ok(); };
  if (!navigator.locks) return go();
  let force = false; try { force = !!sessionStorage.getItem('cyberpad.aqui'); sessionStorage.removeItem('cyberpad.aqui'); } catch {}   // se ha pulsado «Usarla aquí»
  const shut = () => { S.run = null; $('shut').hidden = false; document.body.classList.add('shut'); };
  late = setTimeout(() => { if (force) go(); else shut(); }, 1500);
  const lost = () => {                                     // sin permiso para usar el turno, se sigue sin él; si lo ha pedido otra pestaña, se cede
    if (!S.mine) return go();
    S.mine = false; S.run = null; finish(''); $('shutmsg').textContent = 'CyberPad se está usando en otra pestaña o ventana. Para volver a usarla aquí, recarga la página.'; $('herebox').hidden = true; shut();
  };
  navigator.locks.request('cyberpad', force ? { steal: true } : {}, () => {
    if (!S.mine) { if (!$('shut').hidden || localStorage.getItem(KEY) !== raw) location.reload(); else go(); }
    return new Promise(() => {});                          // el turno se suelta al cerrar la página
  }).catch(lost);
  $('here').onclick = () => { try { sessionStorage.setItem('cyberpad.aqui', 1); } catch {} location.reload(); };
});
