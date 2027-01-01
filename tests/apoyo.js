// Lo que comparten las pruebas: la web servida como en GitHub Pages, un navegador, una cinta que obedece órdenes y un Supabase con
// base de datos de verdad. Cada prueba usa su propio navegador y su propio usuario, así que pueden ir a la vez.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after } from 'node:test';
import { chromium } from 'playwright';

const HERE = path.resolve(import.meta.dirname, '..');
export const WEB = path.resolve(HERE, process.env.WEB || 'dist');          // WEB=. prueba el código sin empaquetar
export const KEY = 'cyberpad.plan', PASSWORD = 'clave-de-prueba';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- Web ----------
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json' };
// Un servidor con la web en /cyberpad/. Lo demás es «otra web» del mismo dominio, como en github.io.
export async function site() {
  const s = { title: '', slow: 0, status: 200 };
  const srv = http.createServer(async (q, r) => {
    const url = q.url.split('?')[0], file = path.join(WEB, url.replace('/cyberpad/', '') || 'index.html');
    if (!url.startsWith('/cyberpad/')) { r.setHeader('content-type', 'text/html'); return r.end('otra web'); }
    if (!fs.existsSync(file)) { r.statusCode = 404; return r.end('no existe'); }
    const html = file.endsWith('.html');
    if (html && s.slow) await sleep(s.slow);
    if (html && s.status !== 200) { r.statusCode = s.status; return r.end('caído'); }
    r.setHeader('content-type', TYPES[file.split('.').pop()] || 'text/plain'); r.setHeader('cache-control', 'max-age=600');
    const body = fs.readFileSync(file);
    r.end(html ? String(body).replace('</title>', `${s.title}</title>`) : body);
  });
  await new Promise(r => srv.listen(0, r));
  s.url = `http://localhost:${srv.address().port}/cyberpad/`; s.close = () => srv.close(); srv.unref();
  return s;
}
const main = await site();
export const URL0 = main.url;
export const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
after(async () => { await browser.close(); main.close(); });

// ---------- Aparato ----------
// state: lo que ya hubiera guardado en el navegador. cloud: su Supabase. belt: con cinta. clock: hora de un reloj que mueve la prueba.
// Un error de la página hace fallar done().
export async function device(state, { cloud, belt, clock, ...opt } = {}) {
  const c = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'UTC', ...opt });
  await c.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await c.route(/supabase\.co\//, r => cloud ? cloud.handle(r) : r.abort());
  if (state) await c.addInitScript(([k, o]) => { if (!localStorage.getItem('sembrado')) { localStorage.setItem('sembrado', 1); localStorage.setItem(k, o); } }, [KEY, typeof state === 'string' ? state : JSON.stringify(state)]);
  if (belt) await c.addInitScript(BELT);
  const p = await c.newPage(); p.errors = [];
  p.on('pageerror', e => p.errors.push(e.stack));
  if (clock) await p.clock.install({ time: new Date(`${clock}Z`) });
  await p.goto(URL0); await p.waitForTimeout(150); if (clock) await p.clock.runFor(1000);
  return p;
}
export const done = async (...pages) => { for (const p of pages) { assert.deepEqual(p.errors, []); await p.context().close(); } };
export const saved = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
export const text = (p, sel) => p.evaluate(s => document.querySelector(s).textContent, sel);
export const tap = (p, sel) => p.evaluate(s => document.querySelector(s).click(), sel);
export const hidden = (p, sel) => p.evaluate(s => document.querySelector(s).hidden, sel);
export const alertOf = p => p.evaluate(() => document.querySelector('#alert').hidden ? '' : document.querySelector('#alertmsg').textContent);
// Una sesión rápida: se salta todos los tramos y la valora.
export async function session(p, r = '0') {
  await tap(p, '#tgo'); await p.waitForTimeout(700);
  await p.evaluate(() => { for (let i = 0; i < 90 && document.querySelector('#rate').hidden; i++) document.querySelector('#skip').click(); });
  await rate(p, r);
}
export async function rate(p, r) { await tap(p, `[data-r="${r}"]`); await p.waitForTimeout(80); await idle(p); }
export async function idle(p) { await p.waitForFunction(() => !/^(Guardando|Entrando)…$/.test(document.querySelector('#cloudmsg').textContent) && !document.querySelector('#entergo').disabled); await p.waitForTimeout(40); }
export const paste = (p, t) => p.evaluate(t => { document.querySelector('#code').value = t; document.querySelector('#load').click(); return document.querySelector('#codemsg').textContent; }, t);

export const day = (s, km, steps = 0) => ({ s, km, steps, up: s / 100, k: s / 10 });
export const entry = (d, x = {}) => ({ d, n: 'Base', s: 1800, km: 2, up: 40, steps: 0, k: 100, r: 0, desk: false, ok: true, hard: false, ...x });
export const finished = () => ({ work: { n: 'Intervalos 3+3', t: [[30, 4, 2]] }, el: 1800, sec: 1800, km: 2, up: 40, kcal: 150, steps: 0, counts: false, loose: null, last: Date.now(), custom: false, i: 3, paused: false, over: true });

// ---------- Supabase ----------
// Entrada simulada y base de datos real (Postgres incrustado), con el rol y el usuario que pondría la API de Supabase.
let pg;
async function postgres() {
  const { PGlite } = await import('@electric-sql/pglite'), db = await PGlite.create();
  await db.exec(`create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
    create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    create table public.sesiones (otra_cosa text); insert into public.sesiones values ('de otra aplicación');`);
  const dir = path.join(HERE, 'supabase/migrations');
  for (let n = 0; n < 2; n++) for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));   // dos veces: repetirlas no debe romper nada
  return db;
}
export const database = () => pg ??= postgres();
export async function as(id, sql, args = []) {             // ejecuta como ese usuario, o sin cuenta si no hay id
  const db = await database();
  return db.transaction(async tx => {
    await tx.query(`set local role ${id ? 'authenticated' : 'anon'}`);
    await tx.query("select set_config('request.jwt.claims', $1, true)", [id ? JSON.stringify({ sub: id, role: 'authenticated' }) : '']);
    return (await tx.query(sql, args)).rows;
  });
}
// mode: '' normal, 'off' sin internet, 'perdida' guarda pero la respuesta no llega, '540' en pausa, '404' sin preparar.
export async function supabase() {
  const db = await database(), email = `u${crypto.randomBytes(6).toString('hex')}@ejemplo.es`;
  const { rows: [{ id }] } = await db.query('insert into auth.users (email) values ($1) returning id', [email]);
  const s = { email, id, mode: '', life: 3600, access: new Set(), refresh: new Set(), passes: 0, calls: 0, before: null, last: null, closed: false };
  s.rows = async sql => (await db.query(sql, [id])).rows;
  s.device = (state, opt) => device(state, { ...opt, cloud: s });
  s.handle = async route => {
    const r = route.request(), u = new URL(r.url()), cors = { 'access-control-allow-origin': '*' };
    const answer = (status, o) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(o) });
    if (s.mode === 'off') return route.abort();
    if (s.mode === '540') return answer(540, { message: 'paused' });
    if (!r.headers().apikey?.startsWith('sb_publishable_')) return answer(401, { message: 'Invalid API key' });
    const body = JSON.parse(r.postData() || '{}'), token = r.headers().authorization?.replace('Bearer ', '');
    const pass = () => { const n = ++s.passes; s.access.add(`A${n}`); s.refresh.add(`R${n}`); return answer(200, { access_token: `A${n}`, refresh_token: `R${n}`, expires_in: s.life }); };
    if (u.pathname === '/auth/v1/token') {
      if (u.searchParams.get('grant_type') === 'password') return body.email === email && body.password === PASSWORD ? pass() : answer(400, { error_code: 'invalid_credentials' });
      return s.refresh.delete(body.refresh_token) ? pass() : answer(400, { error_code: 'refresh_token_not_found' });
    }
    if (u.pathname === '/auth/v1/logout') { s.closed = true; return route.fulfill({ status: 204, headers: cors }); }
    if (u.pathname !== '/rest/v1/rpc/cyberpad_sincronizar' || s.mode === '404') return answer(404, { code: 'PGRST202' });
    if (!s.access.has(token)) return answer(401, { message: 'JWT expired' });
    if (s.before) { const f = s.before; s.before = null; await f(); }
    s.calls++; s.last = body;
    try {
      const [{ o }] = await as(id, 'select public.cyberpad_sincronizar(cambios => $1::jsonb, desde => $2::bigint) as o', [JSON.stringify(body.cambios), body.desde]);
      if (s.hide) delete o.rutas;                          // una base de datos sin la última migración
      return s.mode === 'perdida' ? route.abort() : answer(200, o);
    } catch (e) { return answer(e.code === '42501' ? 403 : 400, { code: e.code, message: e.message }); }
  };
  return s;
}
export async function enter(p, cloud, password = PASSWORD) {
  await p.evaluate(([e, k]) => { document.querySelector('#email').value = e; document.querySelector('#pass').value = k; document.querySelector('#entergo').click(); }, [cloud.email, password]);
  await p.waitForTimeout(50); await idle(p);
  return text(p, '#cloudmsg');
}
export async function sync(p) { await tap(p, '#syncgo'); await p.waitForTimeout(50); await idle(p); return text(p, '#cloudmsg'); }

// ---------- Cinta ----------
// Habla FTMS como la de verdad: cuenta, obedece lo que se le escribe en 2AD9 y contesta. Se maneja desde la prueba con window.belt:
// auto manda un mensaje cada medio segundo; deaf no obedece; refuse es el resultado con el que contesta; silent no contesta; starts: false
// no arranca; far no deja conectar; cut() corta el Bluetooth.
const BELT = `(() => {
  const emitter = () => { const t = {}; return { addEventListener: (k, f) => { (t[k] ??= []).push(f); }, fire: (k, e) => (t[k] || []).forEach(f => f(e)) }; };
  const data = emitter(), control = emitter(), no = async () => { throw new Error('no está'); };
  const b = window.belt = { s: 0, m: 0, n: 0, kmh: 0, inc: 0, goal: 0, goalInc: 0, auto: false, deaf: 0, refuse: 1, orders: [], starts: true };
  data.startNotifications = control.startNotifications = async () => {};
  window.emit = () => {
    if (!gatt.connected) return;
    const v = new DataView(new ArrayBuffer(20));
    v.setUint16(0, 1 << 2 | 1 << 3 | 1 << 10 | 1 << 13, true); v.setUint16(2, Math.round(b.kmh * 100), true); v.setUint16(4, b.m, true); v.setInt16(7, b.inc * 10, true); v.setUint16(11, b.s, true); v.setUint16(13, b.n, true);
    data.fire('characteristicvaluechanged', { target: { value: v } });
  };
  setInterval(() => {
    if (!b.auto) return;
    b.kmh = Math.round((b.kmh + Math.max(-1, Math.min(1, b.goal - b.kmh))) * 10) / 10; b.inc = b.goalInc; if (b.kmh > 0) { b.s++; b.m++; b.n += 2; }
    window.emit();
  }, 500);
  control.writeValueWithResponse = async d => {
    const x = [...d], n = b.refuse, v = new DataView(new ArrayBuffer(3)); b.orders.push({ t: Date.now(), hex: x.map(y => y.toString(16).padStart(2, '0')).join(' '), kmh: b.kmh });
    if (n === 1 || x[0] === 0) { if (x[0] === 0 && n === 5) b.refuse = 1;
      if (!b.deaf) { if (x[0] === 7 && b.starts) setTimeout(() => { b.goal = 1; }, 600); if (x[0] === 8) b.goal = 0; if (x[0] === 2) b.goal = (x[1] | x[2] << 8) / 100; if (x[0] === 3) b.goalInc = (x[1] | x[2] << 8) / 10; } }
    if (b.silent) return; v.setUint8(0, 0x80); v.setUint8(1, x[0]); v.setUint8(2, x[0] === 0 ? 1 : n); setTimeout(() => control.fire('characteristicvaluechanged', { target: { value: v } }), 30);
  };
  const service = { getCharacteristic: async id => id.startsWith('00002acd') ? data : id.startsWith('00002ad9') ? control : no() };
  const d = emitter(), gatt = d.gatt = { connected: false, connect: async () => { if (b.far) throw new Error('lejos'); gatt.connected = true; return gatt; }, disconnect: () => { gatt.connected = false; }, getPrimaryService: async id => id.startsWith('00001826') ? service : no() };
  d.name = 'URTM051'; b.cut = () => { gatt.connected = false; d.fire('gattserverdisconnected', {}); };
  Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => d, getDevices: async () => [] } });
})();`;
export const beat = (p, o) => p.evaluate(o => { Object.assign(window.belt, o); window.emit(); }, o);
export const orders = p => p.evaluate(() => window.belt.orders.map(x => x.hex));
