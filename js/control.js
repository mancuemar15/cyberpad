// Órdenes a la cinta. Las reglas de seguridad del README dependen de este archivo y las comprueba tests/control.test.js.
import { $, clamp, dec, LIMIT, wait } from './base.js';
import { U } from './bluetooth.js';
import { drawCard } from './header.js';
import { drawPage } from './screen.js';
import { S } from './state.js';

// Reglas: Parar adelanta a todo; nunca se manda velocidad con la banda quieta; la velocidad sube y baja poco a poco;
// arrancar exige dos toques; nada se repite solo tras un corte.
const RESULT = { 0: 'sin respuesta', 1: 'correcto', 2: 'no admitida', 3: 'valor no válido', 4: 'fallo', 5: 'sin permiso' };
export let cp = null, owned = false, cap = { ...LIMIT }, reply = null, chain = Promise.resolve();
let turn = 0, halting = 0, starting = false, chasing = false, aim = {}, sentK = 0, sentAt = 0, trail = [];
export const inLine = f => { const p = chain.then(f); chain = p.catch(() => {}); return p; };   // el Bluetooth solo admite una operación a la vez
const fresh = () => Date.now() - S.lastPacket < 3500;
export const moving = () => S.linked && !!cp && S.live.kmh > 0 && fresh() && !halting;
export async function takeControl(ftms) {
  dropControl();
  try {
    const c = await ftms.getCharacteristic(U('2ad9'));
    c.addEventListener('characteristicvaluechanged', e => {
      const v = e.target.value;
      if (v && v.byteLength > 2 && v.getUint8(0) === 0x80 && reply?.op === v.getUint8(1)) reply.done(v.getUint8(2));
    });
    await c.startNotifications();
    cp = c; owned = await order([0]) === 1;
  } catch { cp = null; }
  drawCtl(); drawPage();
}

export function dropControl() {
  cp = null; owned = starting = false; halting = 0; turn++; aim = {}; reply?.done(0); chain = Promise.resolve(); drawCtl();
}

// Manda una orden y espera la respuesta de la cinta. mine: si Parar u otro corte se adelantó, no llega a salir.
function order(bytes, mine = turn, stop = false) {
  return inLine(async () => {
    if (!cp || !stop && mine !== turn) return 0;
    let timer, n = 0; const answer = new Promise(done => { reply = { op: bytes[0], done }; timer = setTimeout(() => done(0), 2500); });
    try { const d = new Uint8Array(bytes); await (cp.writeValueWithResponse ? cp.writeValueWithResponse(d) : cp.writeValue(d)); n = await answer; } catch { n = 4; }
    clearTimeout(timer); reply = null;
    trail = [`${new Date().toLocaleTimeString('es-ES')} ${bytes.map(b => b.toString(16).padStart(2, '0')).join(' ')}: ${RESULT[n] || n}`, ...trail].slice(0, 12);
    S.card['Últimas órdenes'] = `\n  ${trail.join('\n  ')}`; drawCard();
    return n;
  });
}

async function command(bytes, stop = false) {
  const mine = turn; let n = await order(bytes, mine, stop);
  if (n === 5) { owned = await order([0], mine, stop) === 1; n = await order(bytes, mine, stop); }
  return n;
}
const until = async (test, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (test()) return true; await wait(150); } return test(); };

// kind: 1 parar, 2 pausar. Se fía de la banda, no de la respuesta: insiste hasta ver velocidad cero.
export async function halt(kind = 1) {
  if (!cp) return false;
  const counting = starting; starting = false;             // puede que la banda esté en la cuenta atrás
  turn++; aim = {}; reply?.done(0);
  const id = halting = turn; drawCtl();
  const obeyed = () => S.linked && S.live.kmh === 0 && fresh();
  for (let i = 0; i < 3 && cp && id === halting; i++) {
    const from = S.live.kmh;
    await command([8, i ? 1 : kind], true);
    await until(() => obeyed() || S.live.kmh < from || id !== halting, 2500);
    if (S.live.kmh < from || obeyed()) { await until(() => obeyed() || id !== halting, 9000); if (obeyed()) break; }
  }
  if (counting && id === halting && await until(() => S.live.kmh > 0 || id !== halting, 4000) && id === halting) { halting = 0; return halt(1); }
  if (id !== halting) return false;                        // otra pulsación de Parar tomó el relevo
  const done = obeyed(); halting = 0;
  note(done ? '' : 'LA CINTA NO SE HA PARADO. Usa el mando.');
  drawCtl(); return done;
}

async function start() {
  if (!cp || starting || halting || S.live.kmh > 0) return;
  starting = true; const mine = turn; note('Arrancando. Colócate y espera a que se mueva.'); drawCtl();
  let ok = false;
  for (let i = 0; i < 2 && !ok && mine === turn; i++) { const n = await command([7]); if (n > 1) break; ok = await until(() => S.live.kmh > 0 || mine !== turn, 6000) && S.live.kmh > 0; }  // el primer arranque tras parar a veces no hace efecto
  if (mine !== turn) return;
  starting = false; note(ok ? '' : 'No ha arrancado. Prueba con el mando.'); drawCtl();
}

// Lleva la banda hasta lo pedido: la cuesta de una vez y la velocidad en pasos de 0,5 km/h como máximo.
export function want(k, i) {
  if (!moving()) return;
  if (k !== undefined) aim.k = Math.round(clamp(k, cap.kmh) * 10) / 10;
  if (i !== undefined) aim.i = Math.round(clamp(i, cap.inc));
  drawCtl(); chase();
}

async function chase() {
  if (chasing) return; chasing = true; const mine = turn, bad = n => { note(`La cinta no ha aceptado el cambio (${RESULT[n] || n}). Usa el mando.`); };
  while (mine === turn && moving() && (aim.i !== undefined || aim.k !== undefined)) {
    if (aim.i !== undefined) {
      const i = aim.i, n = await command([3, i * 10 & 255, i * 10 >> 8]);
      if (mine !== turn) break;
      if (aim.i === i) delete aim.i;
      if (n !== 1) bad(n);
    } else {
      const now = Date.now() - sentAt < 4000 ? sentK : S.live.kmh, k = Math.round((now + clamp(aim.k - now, [-.5, .5])) * 10) / 10, x = Math.round(k * 100);
      sentK = k; sentAt = Date.now(); const n = await command([2, x & 255, x >> 8]);
      if (mine !== turn) break;
      if (n !== 1) { delete aim.k; bad(n); } else if (k === aim.k) delete aim.k; else await wait(800);
    }
    drawCtl();
  }
  chasing = false; if (mine !== turn && moving() && (aim.i !== undefined || aim.k !== undefined)) chase();
  drawCtl();
}
let noteAt = 0;
function note(t) { $('ctlmsg').textContent = t; noteAt = Date.now(); }
let armed = 0;
export function drawCtl() {
  const on = S.linked && !!cp, still0 = S.live.kmh === 0 && !halting;
  $('ctl').hidden = !on;
  if (!on) { fit(); return; }
  if ($('ctlmsg').textContent && !halting && !starting && Date.now() - noteAt > 8000 && !/NO SE HA/.test($('ctlmsg').textContent)) note('');
  const recent = Date.now() - sentAt < 4000, k = aim.k ?? (recent ? sentK : S.live.kmh), i = aim.i ?? S.live.inc;
  $('knobs').hidden = still0; $('halt').hidden = still0 && !starting; $('start').hidden = S.live.kmh > 0 || starting || !!halting;
  $('ck').textContent = k === undefined ? '–' : dec(k, 1); $('ci').textContent = i === undefined ? '–' : `${dec(i, 0)} %`;
  $('kdn').disabled = !moving() || k <= cap.kmh[0]; $('kup').disabled = !moving() || k >= cap.kmh[1];
  $('idn').disabled = !moving() || i <= cap.inc[0]; $('iup').disabled = !moving() || i >= cap.inc[1];
  $('halt').textContent = halting ? 'Parando. Toca para insistir' : 'Parar';
  if (Date.now() - armed > 4000) $('start').textContent = 'Arrancar';
  fit();
}

export function fit() { document.body.style.paddingBottom = `${$('dock').offsetHeight + 24}px`; }

export function init() {
  $('halt').onclick = () => { halt(1); };
  $('start').onclick = () => {                               // dos toques: el primero avisa, el segundo arranca
    if (Date.now() - armed < 4000) { armed = 0; start(); } else { armed = Date.now(); $('start').textContent = 'Toca otra vez para arrancar'; }
  };
  for (const [id, dk, di] of [['kdn', -.5], ['kup', .5], ['idn', 0, -1], ['iup', 0, 1]]) $(id).onclick = () => {
    if (di) want(undefined, (aim.i ?? S.live.inc ?? 0) + di); else want((aim.k ?? (Date.now() - sentAt < 4000 ? sentK : S.live.kmh)) + dk);
  };
}
