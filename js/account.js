// Cuenta y base de datos.
import { $ } from './base.js';
import { dayKey, EMPTY, markAll, out, since } from './days.js';
import { refresh } from './screen.js';
import { S } from './state.js';
import { clean, isDay, isId, isObj, keep, KEY, me, PREFS, START, isText, isTime, trouble, was } from './store.js';

// La base de datos es la que manda; aquí queda una copia para seguir caminando sin internet. Se sube solo lo nuevo y se baja solo lo que
// este aparato no ha visto. Juntar y decidir qué vale lo hace cyberpad_sincronizar(), en supabase/migrations.

// Proyecto de Supabase. La clave «publishable» es pública: protegen las reglas de cada tabla
const DB = { url: 'https://sazqxdzgppcmirkrqpjw.supabase.co', key: 'sb_publishable_WhTuvsG9OsVDswvzT5n86Q_P3c7KsG0' };
const ACCOUNT = 'cyberpad.cuenta';
const NAMES = { i: 'sesion_del_plan', off: 'dureza', seed: 'recorrido', kg: 'peso', snd: 'voz', bip: 'pitido', auto: 'automatico_al_entrenar', autod: 'automatico_al_trabajar', r: 'ruta', pace: 'ritmo', eff: 'esfuerzo', d: 'tarea', min: 'minutos', h: 'cuesta_maxima', mix: 'forma' };
export let account = null, job = null, repeat = false, later = 0, syncedAt = 0;
const allDays = () => ({ ...me.far, [me.dev]: me.days });
function dayOut(id, k) {                                   // lo que aún se puede descartar no sale de aquí: en la base de datos los días solo crecen
  const x = allDays()[id]?.[k]; if (!x || !(S.run?.loose && id === me.dev && k === dayKey())) return x;
  return Object.fromEntries(Object.keys(EMPTY).map(f => [f, Math.max(0, x[f] - S.run.loose[f])]));
}

export function pack() {                                          // copia completa, para el botón de Ajustes
  const o = { cyberpad: 1, at: {} }; for (const f in START) { o[f] = me[f]; o.at[f] = me.at[f]; }
  return JSON.stringify({ ...o, belt: me.belt, names: me.names, by: allDays(), log: me.log, routes: me.routes });
}

// Junta otra copia con lo de aquí. truth: viene de la base de datos y manda ella, salvo en lo que aún no se ha subido.
export function merge(c, truth) {
  let all = true;
  for (const [id, days] of Object.entries(c.by)) {
    const to = id === me.dev ? me.days : me.far[id] ??= {};
    for (const k in days) {
      if (truth && id !== me.dev && !out.days.has(`${id}/${k}`)) { to[k] = days[k]; continue; }
      const a = to[k] ||= { ...EMPTY }; for (const f in EMPTY) a[f] = Math.max(a[f], days[k][f]);
    }
  }
  me.names = { ...me.names, ...c.names, [me.dev]: me.names[me.dev] };
  const key = x => `${x.d}/${x.by || ''}`, log = new Map(c.log.map(x => [key(x), x]));   // dos aparatos pueden guardar en el mismo instante
  for (const x of me.log) if (!log.has(key(x)) || !truth || out.log.has(x.d)) log.set(key(x), x);
  me.log = [...log.values()].sort((a, b) => a.d - b.d);
  for (const [id, x] of Object.entries(c.routes)) if (x.at >= (me.routes[id]?.at ?? -1)) me.routes[id] = x;
  for (const f in START) if (f in c && (c.at[f] > me.at[f] || c.at[f] === me.at[f] && (truth || c[f] > me[f]))) {
    if (S.run && f in PREFS && c[f] !== me[f]) { all = false; continue; }   // otro aparato no cambia cómo se comporta la cinta a mitad de sesión
    if (f === 'i' && S.view === me.i) S.view = c.i; me[f] = was[f] = c[f]; me.at[f] = c.at[f];
  }
  if (c.belt && c.belt.at > (me.belt?.at || 0) && !(S.linked && S.counted)) me.belt = c.belt;
  return all;
}
const fail = (text, hard) => Object.assign(new Error(text), { hard });   // hard: no se arregla solo
async function ask(path, body, token) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
  try {
    const r = await fetch(DB.url + path, { method: 'POST', cache: 'no-store', signal: stop.signal, headers: { apikey: DB.key, 'Content-Type': 'application/json', ...token && { Authorization: `Bearer ${token}` } }, body: JSON.stringify(body) }), text = await r.text();
    let o = null; try { o = JSON.parse(text); } catch {}
    return { status: r.status, o };
  } catch { throw fail('Sin conexión con la base de datos. Lo intentaré otra vez más tarde.'); }
  finally { clearTimeout(t); }
}

function refused({ status, o }) {
  if (status === 404) return fail('Falta preparar la base de datos: hay que ejecutar en ella el archivo de supabase/migrations.', true);
  if (status === 429 || status >= 500 || status < 400) return fail(`La base de datos no responde (${status}). Si llevas tiempo sin usarla puede estar en pausa: se reactiva en supabase.com.`);
  return fail(`La base de datos no acepta los datos (${status}${isText(o?.message) ? `, ${o.message}` : ''}).`, true);
}

function admit(o, email) {
  account = { email, access: o.access_token, refresh: o.refresh_token, until: Date.now() + (o.expires_in - 60) * 1000 };
  try { localStorage.setItem(ACCOUNT, JSON.stringify(account)); } catch {}
  return account.access;
}

function expel() { account = null; try { localStorage.removeItem(ACCOUNT); } catch {} }
async function ticket(renew) {                             // el pase dura una hora; con el de renovación se pide otro
  if (!renew && Date.now() < account.until) return account.access;
  const who = account, r = await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: who.refresh });
  if (account !== who) throw fail('');
  if (r.status === 200 && r.o?.refresh_token) return admit(r.o, who.email);
  if (r.status === 429 || r.status >= 500 || r.status < 400) throw refused(r);
  expel(); throw fail('Tu cuenta se ha cerrado en este aparato. Vuelve a entrar en Ajustes y se subirá lo pendiente.', true);
}
const plain = x => x.replace(/[\0\p{Cs}]/gu, '');          // caracteres sueltos que Postgres no admite
async function pass() {
  for (let n = 0; n < 2; n++) {
    for (const k in since) since[k].clear(); S.dirty = false;
    const who = account, dias = {}, ajustes = {};
    for (const x of out.days) { const [id, k] = x.split('/'), o = isId(id) && isDay(k) && dayOut(id, k); if (o) (dias[id] ??= {})[k] = o; }
    for (const f in START) ajustes[NAMES[f]] = { v: isText(me[f]) ? plain(me[f]) : me[f], at: me.at[f] };
    if (me.belt) ajustes.cinta = { v: me.belt, at: Math.round(me.belt.at) };
    const sesiones = me.log.filter(x => out.log.has(x.d)).map(x => { const o = { ...x }; for (const f in o) if (isText(o[f])) o[f] = plain(o[f]); return o; });
    const rutas = {}; for (const id of out.routes) { const x = me.routes[id]; if (x) rutas[id] = { at: x.at, v: x.v && { ...x.v, n: plain(x.v.n) } }; }
    const body = { cambios: { aparato: me.dev, aparatos: me.names, ajustes, dias, sesiones, rutas }, desde: me.rev }, path = '/rest/v1/rpc/cyberpad_sincronizar';
    let r;
    try {
      r = await ask(path, body, await ticket()); if (r.status === 401) r = await ask(path, body, await ticket(true));
      if (r.status !== 200 || !isObj(r.o) || !isTime(r.o.rev)) throw refused(r);
    } catch (e) { S.dirty = true; throw e; }
    if (account?.email !== who.email) return;
    const o = r.o, other = me.origin && o.origen !== me.origin || o.rev < me.rev;   // base de datos nueva o restaurada: se le vuelve a dar todo
    me.origin = isText(o.origen) ? o.origen : '';
    if (other) { me.rev = 0; markAll(); continue; }
    for (const k in out) if (k !== 'routes' || isObj(o.rutas)) for (const x of out[k]) if (!since[k].has(x)) out[k].delete(x);
    const got = { at: {}, by: o.dias, names: o.aparatos, log: o.sesiones, routes: o.rutas, belt: o.ajustes?.cinta?.v };
    for (const f in START) { const x = o.ajustes?.[NAMES[f]]; if (isObj(x)) { got[f] = x.v; got.at[f] = x.at; } }
    const before = pack(); if (merge(clean(got, me.dev), true)) me.rev = o.rev;
    keep(); if (pack() !== before) refresh();
    return;
  }
}

// Devuelve el motivo si no se ha podido, o nada si ha ido bien.
export function sync() {
  clearTimeout(later);
  if (!account || !S.mine) return Promise.resolve('');
  if (job) { repeat = true; return job; }
  $('cloudmsg').textContent = 'Guardando…';
  return job = pass().then(() => { syncedAt = Date.now(); trouble('cloud'); return ''; }, e => { trouble('cloud', e.hard ? `Tus datos no se están guardando en la base de datos. ${e.message}` : ''); return e.message; })
    .then(text => { job = null; $('cloudmsg').textContent = text; drawCloud(); if (repeat) { repeat = false; soon(1000); } return text; });
}

export function soon(ms) { S.dirty = true; clearTimeout(later); later = setTimeout(sync, ms); }
export function drawCloud() {
  $('cloudbox').hidden = !DB.url; $('enter').hidden = !!account; $('inside1').hidden = !account; $('guest').hidden = !DB.url || !!account; if (!account) return;
  const m = Math.floor((Date.now() - syncedAt) / 6e4), n = out.log.size;
  $('cloudwho').textContent = `Has entrado como ${account.email}. ${n ? `${n === 1 ? 'Queda 1 sesión' : `Quedan ${n} sesiones`} por subir.` : syncedAt ? `Guardado en la base de datos ${m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : `a las ${new Date(syncedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`}.` : ''}`;
  $('clouddev').textContent = `Aparatos: ${Object.entries(me.names).map(([id, n]) => id === me.dev ? `${n} (este)` : n).join(', ')}.`;
}

export function init() {
  try { const o = JSON.parse(localStorage.getItem(ACCOUNT)); if (DB.url && o?.refresh) account = o; } catch {}
  try { localStorage.removeItem('cyberpad.github'); } catch {}   // clave de la versión que compartía por GitHub
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { if (Date.now() - syncedAt > 3e4) sync(); return; }
    keep(); if (S.dirty && Date.now() - syncedAt > 12e4) sync();
  });
  addEventListener('online', () => sync());
  setInterval(() => { if (S.dirty || !document.hidden) sync(); }, 6e5);
  setInterval(drawCloud, 3e4);
  $('enter').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim(), tell = t => { $('cloudmsg').textContent = t; };
    $('entergo').disabled = true; tell('Entrando…');
    try {
      const r = await ask('/auth/v1/token?grant_type=password', { email, password: $('pass').value });
      if (r.status === 200 && r.o?.refresh_token) { admit(r.o, email); $('pass').value = ''; drawCloud(); await sync(); }
      else if (r.o?.error_code === 'email_not_confirmed') tell('Falta confirmar ese correo. Puedes hacerlo en Authentication, en el panel de Supabase.');
      else if (r.status === 400 || r.status === 422) tell('El correo o la contraseña no son correctos.');
      else throw r.status === 429 ? fail('Demasiados intentos. Espera un poco y prueba otra vez.') : refused(r);
    } catch (x) { tell(x.message); }
    $('entergo').disabled = false; drawCloud();
  };
  $('guestgo').onclick = () => { document.querySelector('#tabs [data-m=more]').click(); $('email').focus(); };
  $('syncgo').onclick = () => sync();
  $('leave').onclick = async () => {                         // al salir no queda nada aquí, así que antes tiene que estar todo arriba
    const tell = t => { $('cloudmsg').textContent = t; };
    if (S.linked && S.live.kmh > 0) return tell('Para la cinta antes de salir.');
    if (job) await job;
    const bad = await sync(); if (!account) return;
    if (bad || Object.values(out).some(x => x.size)) return tell(`Sigues dentro para no perder lo que falta por subir. ${bad}`);
    await ask('/auth/v1/logout?scope=local', {}, account.access).catch(() => {});
    S.mine = false; expel(); try { localStorage.removeItem(KEY); } catch {} location.reload();
  };
}
