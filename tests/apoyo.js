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
export const WEB = path.resolve(HERE, process.env.WEB || 'dist');
export const KEY = 'cyberpad.plan', PASSWORD = 'clave-de-prueba';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- Web ----------
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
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
// account: pase de la cuenta, si ya había entrado. Un error de la página hace fallar done().
export async function device(state, { cloud, belt, clock, account, ...opt } = {}) {
  const c = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'UTC', ...opt });
  await c.route(/supabase\.co\//, r => cloud ? cloud.handle(r) : r.abort());
  if (state) await c.addInitScript(([k, o]) => { if (!localStorage.getItem('sembrado')) { localStorage.setItem('sembrado', 1); localStorage.setItem(k, o); } }, [KEY, typeof state === 'string' ? state : JSON.stringify(state)]);
  if (account) await c.addInitScript(o => { if (!localStorage.getItem('cuenta.sembrada')) { localStorage.setItem('cuenta.sembrada', 1); localStorage.setItem('cyberpad.cuenta', o); } }, JSON.stringify(account));
  if (belt) await c.addInitScript(BELT);
  const p = await c.newPage(); p.errors = [];
  p.on('pageerror', e => p.errors.push(e.stack));
  if (clock) await p.clock.install({ time: new Date(`${clock}Z`) });
  await p.goto(URL0); await p.waitForTimeout(150); if (clock) await p.clock.runFor(1000);
  return p;
}
export const done = async (...pages) => { for (const p of pages) { assert.deepEqual(p.errors, []); await p.context().close(); } };
export const saved = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
// Cada cosa de la página se busca por su data-testid. Un texto que empieza por [ es un selector normal.
const at = id => id.startsWith('[') ? id : `[data-testid="${id}"]`;
export const there = (p, id) => p.evaluate(s => !!document.querySelector(s), at(id));
export const text = (p, id) => p.evaluate(s => document.querySelector(s)?.textContent ?? '', at(id));
export const tap = (p, id) => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error(`No está ${s}`); e.click(); }, at(id));
export const disabled = (p, id) => p.evaluate(s => document.querySelector(s).disabled, at(id));
export const isOn = (p, id) => p.evaluate(s => document.querySelector(`${s} input`).checked, at(id));
export const turn = (p, id) => tap(p, `[data-testid="${id}"] input`);   // un interruptor
export const go = async (p, tab) => { await tap(p, `ir-${tab}`); await p.waitForTimeout(40); };   // train, route, desk, data, more
export const UP = '[aria-label="Subir velocidad"]', DOWN = '[aria-label="Bajar velocidad"]', STEEPER = '[aria-label="Subir cuesta"]', FLATTER = '[aria-label="Bajar cuesta"]';
export const alertOf = p => text(p, 'problema');
// Lo caminado hoy: pasos, km y minutos.
export const today = async p => { await go(p, 'train'); return p.evaluate(() => [document.querySelector('[data-testid=objetivo] b'), ...document.querySelectorAll('[data-testid=hoy] dd')].slice(0, 3).map(x => x.textContent)); };   // pasos, km y minutos

// Terminar antes de tiempo está detrás de Pausa.
export async function end(p) { if (await text(p, 'pausa') === 'Pausa') await tap(p, 'pausa'); await p.waitForTimeout(40); await tap(p, 'terminar'); await p.waitForTimeout(40); }
// Una sesión rápida: se salta todos los tramos y la valora.
export async function session(p, r = '0') { await go(p, 'train'); await tap(p, 'empezar'); await p.waitForTimeout(700); await skipAll(p); await rate(p, r); }
export async function skipAll(p) { for (let i = 0; i < 90 && !await there(p, 'valorar'); i++) await tap(p, 'siguiente'); }
export async function rate(p, r) { await tap(p, r === 'x' ? 'descartar' : `valorar-${r}`); await p.waitForTimeout(80); await idle(p); }
// Espera a que acabe lo que esté haciendo la cuenta.
export async function idle(p) {
  if (!await there(p, 'ir-more')) { await p.waitForTimeout(300); return; }   // en plena sesión no hay pestañas
  await go(p, 'more'); await p.waitForFunction(() => !/^(Guardando|Entrando)…$/.test(document.querySelector('[data-testid=nube]')?.textContent ?? '') && !document.querySelector('[data-testid=entrar-ya]')?.disabled); await p.waitForTimeout(40); }
export async function paste(p, t) { await go(p, 'more'); if (!await p.isVisible('[data-testid=codigo]')) await tap(p, '[data-testid=pegar] button'); await p.fill('[data-testid=codigo]', t); await tap(p, 'cargar'); await p.waitForTimeout(40); return text(p, 'cargado'); }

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
// Claves de acceso: lo justo del protocolo para comprobar de verdad lo que manda la web. La clave pública sale de lo que firma el autenticador.
const raw = x => Buffer.from(x, 'base64url'), sha = x => crypto.createHash('sha256').update(x).digest(), ORIGIN = () => new URL(URL0).origin;
const challenged = (c, type, challenge) => { const o = JSON.parse(raw(c.response.clientDataJSON)); return o.type === type && o.challenge === challenge && o.origin === ORIGIN(); };
const publicKey = attestation => { const b = raw(attestation), x = b.indexOf(Buffer.from([0x21, 0x58, 0x20])), y = b.indexOf(Buffer.from([0x22, 0x58, 0x20]), x + 35); return crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b.subarray(x + 3, x + 35).toString('base64url'), y: b.subarray(y + 3, y + 35).toString('base64url') } }); };
function passkeys(s, { method, path: where, body, inside, answer, pass }) {
  if (!s.passkeys) return answer(404, { code: 404, error_code: 'passkey_disabled', msg: 'Passkeys are disabled' });
  const ask = () => { const id = crypto.randomUUID(), challenge = crypto.randomBytes(32).toString('base64url'); s.challenges.set(id, challenge); return { challenge_id: id, expires_at: Math.floor(Date.now() / 1000) + 300, options: { challenge, timeout: 2000 } }; }, open = () => { const x = s.challenges.get(body.challenge_id); s.challenges.delete(body.challenge_id); return x; };
  if (where === '/authentication/options') { const o = ask(); Object.assign(o.options, { rpId: 'localhost', userVerification: 'preferred' }); return answer(200, o); }
  if (where === '/authentication/verify') {
    const challenge = open(), c = body.credential, key = s.keys.get(c.id); if (!challenge) return answer(400, { error_code: 'webauthn_challenge_expired' }); if (!key) return answer(400, { error_code: 'webauthn_credential_not_found' });
    const data = raw(c.response.authenticatorData), good = challenged(c, 'webauthn.get', challenge) && data.subarray(0, 32).equals(sha('localhost')) && crypto.verify('sha256', Buffer.concat([data, sha(raw(c.response.clientDataJSON))]), key.key, raw(c.response.signature)) && raw(c.response.userHandle).toString() === s.id;
    return good ? pass() : answer(400, { error_code: 'webauthn_verification_failed' });
  }
  if (!inside) return answer(401, { message: 'JWT expired' });
  if (where === '/registration/options') { const o = ask(); Object.assign(o.options, { rp: { id: 'localhost', name: 'CyberPad' }, user: { id: Buffer.from(s.id).toString('base64url'), name: s.email, displayName: s.email }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' }, excludeCredentials: [...s.keys.keys()].map(id => ({ type: 'public-key', id })) }); return answer(200, o); }
  const show = (id, { id: uuid, at }) => ({ id: uuid, friendly_name: 'Contraseñas de iCloud', created_at: at });
  if (where === '/registration/verify') { const challenge = open(), c = body.credential; if (!challenge || !challenged(c, 'webauthn.create', challenge)) return answer(400, { error_code: 'webauthn_verification_failed' }); const x = { id: crypto.randomUUID(), at: new Date().toISOString(), key: publicKey(c.response.attestationObject) }; s.keys.set(c.id, x); return answer(200, show(c.id, x)); }
  if (method === 'GET') return answer(200, [...s.keys].map(x => show(...x)));
  for (const [id, x] of s.keys) if (method === 'DELETE' && where === `/${x.id}`) s.keys.delete(id);
  return answer(200, {});
}
// Un teléfono o un ordenador que sabe usar claves de acceso. from: trae las de otro, como al leer el QR con el teléfono. yes: si la persona acepta.
export async function authenticator(p, { from, yes = true } = {}) {
  const c = await p.context().newCDPSession(p); await c.send('WebAuthn.enable'); const { authenticatorId } = await c.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: yes, automaticPresenceSimulation: yes } });
  const list = async () => (await c.send('WebAuthn.getCredentials', { authenticatorId })).credentials; for (const credential of await from?.list() ?? []) await c.send('WebAuthn.addCredential', { authenticatorId, credential }); return { list };
}
// mode: '' normal, 'off' sin internet, 'perdida' guarda pero la respuesta no llega, '540' en pausa, '404' sin preparar.
export async function supabase() {
  const db = await database(), email = `u${crypto.randomBytes(6).toString('hex')}@ejemplo.es`;
  const { rows: [{ id }] } = await db.query('insert into auth.users (email) values ($1) returning id', [email]);
  const s = { email, id, mode: '', life: 3600, access: new Set(), refresh: new Set(), passes: 0, calls: 0, before: null, last: null, closed: false, passkeys: true, keys: new Map(), challenges: new Map() };
  s.rows = async sql => (await db.query(sql, [id])).rows;
  // inside: ya había entrado en la cuenta antes de abrir.
  s.device = (state, { inside, ...opt } = {}) => { const n = ++s.passes; if (inside) { s.access.add(`A${n}`); s.refresh.add(`R${n}`); } return device(state, { ...opt, cloud: s, ...inside && { account: { email, access: `A${n}`, refresh: `R${n}`, until: Date.now() + 36e5 } } }); };
  s.handle = async route => {
    const r = route.request(), u = new URL(r.url()), cors = { 'access-control-allow-origin': '*' };
    const answer = (status, o) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(o) });
    if (s.mode === 'off') return route.abort();
    if (s.mode === '540') return answer(540, { message: 'paused' });
    if (!r.headers().apikey?.startsWith('sb_publishable_')) return answer(401, { message: 'Invalid API key' });
    const body = JSON.parse(r.postData() || '{}'), token = r.headers().authorization?.replace('Bearer ', '');
    const pass = () => { const n = ++s.passes; s.access.add(`A${n}`); s.refresh.add(`R${n}`); return answer(200, { access_token: `A${n}`, refresh_token: `R${n}`, expires_in: s.life, user: { id, email } }); };
    if (u.pathname === '/auth/v1/token') {
      if (u.searchParams.get('grant_type') === 'password') return body.email === email && body.password === PASSWORD ? pass() : answer(400, { error_code: 'invalid_credentials' });
      return s.refresh.delete(body.refresh_token) ? pass() : answer(400, { error_code: 'refresh_token_not_found' });
    }
    if (u.pathname.startsWith('/auth/v1/passkeys')) return passkeys(s, { method: r.method(), path: u.pathname.slice(17), body, inside: s.access.has(token), answer, pass });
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
  await go(p, 'more'); await p.fill('[data-testid=correo]', cloud.email); await p.fill('[data-testid=clave]', password); await tap(p, 'entrar-ya');
  await p.waitForTimeout(50); await idle(p);
  return text(p, 'nube');
}
// En plena sesión no se llega a Ajustes: se provoca como cuando vuelve internet.
export async function sync(p) { if (await there(p, 'ir-more')) { await go(p, 'more'); await tap(p, 'guardar-ya'); } else await p.evaluate(() => { dispatchEvent(new Event('online')); }); await p.waitForTimeout(50); await idle(p); return text(p, 'nube'); }

// ---------- Cinta ----------
const BELT = fs.readFileSync(path.join(HERE, 'sim/cinta.js'), 'utf8');   // se maneja con window.belt: está explicado en el archivo
export const beat = (p, o) => p.evaluate(o => { Object.assign(window.belt, o); window.emit(); }, o);
export const orders = p => p.evaluate(() => window.belt.orders.map(x => x.hex));
