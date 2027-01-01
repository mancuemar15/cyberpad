// Órdenes a la cinta: el único sitio del que salen. Las reglas de docs/seguridad.md dependen de este archivo y las comprueban
// control.test.ts y tests/control.test.js.
//
// Parar adelanta a todo; nunca se manda velocidad con la banda quieta; la velocidad sube y baja poco a poco; arrancar exige dos toques;
// nada se repite solo tras un corte.
import { command } from '../../domain/ftms.ts';
import { clamp } from '../../domain/limits.ts';
import { U, wait } from './gatt.ts';
import { addToCard, belt, isMoving } from './state.ts';

const RESULT: Record<number, string> = { 0: 'sin respuesta', 1: 'correcto', 2: 'no admitida', 3: 'valor no válido', 4: 'fallo', 5: 'sin permiso' };
let point: BluetoothRemoteGATTCharacteristic | null = null, reply: { op: number | undefined; done: (n: number) => void } | null = null, chain: Promise<unknown> = Promise.resolve();
let turn = 0, halting = 0, starting = false, chasing = false, aim: { k?: number; i?: number } = {}, sentK = 0, sentAt = 0, setI = 0, setIAt = 0, noteAt = 0, armedAt = 0, trail: string[] = [];

const get = () => belt.getState(), moving = () => isMoving(get()), still = () => get().live.kmh === 0;
// La banda tarda en reflejar lo que ha aceptado: durante 4 segundos se cuenta con ello, para que dos toques seguidos sumen dos.
const fresh = () => Date.now() - get().lastPacket < 3500, lately = (at: number) => Date.now() - at < 4000, recent = () => lately(sentAt);
const goingTo = () => ({ kmh: aim.k ?? (recent() ? sentK : get().live.kmh), inc: aim.i ?? (lately(setIAt) ? setI : get().live.inc) });

// Pasa al estado lo que se ve desde fuera.
export function show() {
  const { note: n } = get(), { kmh, inc } = goingTo(), doing = halting ? 'stopping' : starting ? 'starting' : null;
  belt.setState({ control: !!point, doing, armed: Date.now() - armedAt < 4000, now: Date.now(), target: { ...kmh !== undefined && { kmh }, ...inc !== undefined && { inc } } });
  if (n.text && !n.alarm && !doing && Date.now() - noteAt > 8000) note('');
}
function note(text: string, alarm = false) { noteAt = Date.now(); belt.setState({ note: { text, alarm } }); }

// El Bluetooth solo admite una operación a la vez.
export function inLine<T>(f: () => Promise<T>): Promise<T> { const p = chain.then(f); chain = p.catch(() => null); return p; }

export async function takeControl(ftms: BluetoothRemoteGATTService) {
  dropControl();
  try {
    const c = await ftms.getCharacteristic(U('2ad9'));
    c.addEventListener('characteristicvaluechanged', e => {
      const v = (e.target as BluetoothRemoteGATTCharacteristic).value;
      if (v && v.byteLength > 2 && v.getUint8(0) === 0x80 && reply?.op === v.getUint8(1)) reply.done(v.getUint8(2));
    });
    await c.startNotifications();
    point = c; belt.setState({ owned: await order(command.ask) === 1 });
  } catch { point = null; }
  show();
}

export function dropControl() {
  point = null; starting = false; halting = 0; turn++; aim = {}; sentAt = setIAt = 0; reply?.done(0); chain = Promise.resolve(); belt.setState({ owned: false }); show();
}

// Manda una orden y espera la respuesta de la cinta. mine: si Parar u otro corte se adelantó, no llega a salir.
function order(bytes: readonly number[], mine = turn, stop = false): Promise<number> {
  return inLine(async () => {
    const c = point; if (!c || !stop && mine !== turn) return 0;
    let timer = 0, n: number;
    const answer = new Promise<number>(done => { reply = { op: bytes[0], done }; timer = window.setTimeout(() => { done(0); }, 2500); });
    try { const d = new Uint8Array(bytes); await (c.writeValueWithResponse ? c.writeValueWithResponse(d) : c.writeValue(d)); n = await answer; } catch { n = 4; }
    clearTimeout(timer); reply = null;
    trail = [`${new Date().toLocaleTimeString('es-ES')} ${bytes.map(b => b.toString(16).padStart(2, '0')).join(' ')}: ${RESULT[n] ?? n}`, ...trail].slice(0, 12);
    addToCard({ 'Últimas órdenes': `\n  ${trail.join('\n  ')}` });
    return n;
  });
}

async function send(bytes: readonly number[], stop = false) {
  const mine = turn; let n = await order(bytes, mine, stop);
  if (n === 5) { belt.setState({ owned: await order(command.ask, mine, stop) === 1 }); n = await order(bytes, mine, stop); }
  return n;
}
const until = async (test: () => boolean, ms: number) => { const end = Date.now() + ms; while (Date.now() < end) { if (test()) return true; await wait(150); } return test(); };

// Se fía de la banda, no de la respuesta: insiste hasta ver velocidad cero.
export async function halt(kind: 'stop' | 'pause' = 'stop'): Promise<boolean> {
  if (!point) { note('Ahora no llega a la cinta. Párala con su mando.'); return false; }
  const counting = starting; starting = false;             // puede que la banda esté en la cuenta atrás
  turn++; aim = {}; reply?.done(0);
  const id = halting = turn; show();
  const obeyed = () => get().linked && still() && fresh(), replaced = () => id !== halting, speed = () => get().live.kmh ?? NaN;
  for (let i = 0; i < 3 && point && !replaced(); i++) {
    const from = speed();
    await send(i ? command.stop : command[kind], true);
    await until(() => obeyed() || speed() < from || replaced(), 2500);
    if (speed() < from || obeyed()) { await until(() => obeyed() || replaced(), 9000); if (obeyed()) break; }
  }
  if (counting && !replaced() && await until(() => speed() > 0 || replaced(), 4000) && !replaced()) { halting = 0; return halt(); }
  if (replaced()) return false;                            // otra pulsación de Parar tomó el relevo
  const done = obeyed(); halting = 0;
  if (done) note(''); else note('LA CINTA NO SE HA PARADO. Usa el mando.', true);
  show(); return done;
}

// Dos toques: el primero avisa, el segundo arranca.
export function pressStart() {
  if (Date.now() - armedAt < 4000) { armedAt = 0; void start(); return; }
  armedAt = Date.now(); show(); window.setTimeout(show, 4000);
}
async function start() {
  const speed = () => get().live.kmh ?? 0;
  if (!point || starting || halting || speed() > 0) return;
  starting = true; const mine = turn; note('Arrancando. Colócate y espera a que se mueva.'); show();
  let ok = false;
  for (let i = 0; i < 2 && !ok && mine === turn; i++) { const n = await send(command.start); if (n > 1) break; ok = await until(() => speed() > 0 || mine !== turn, 6000) && speed() > 0; }   // el primer arranque tras parar a veces no hace efecto
  if (mine !== turn) return;
  starting = false; note(ok ? '' : 'No ha arrancado. Prueba con el mando.'); show();
}

// Lleva la banda hasta lo pedido: la cuesta de una vez y la velocidad en pasos de 0,5 km/h como máximo.
export function want(kmh?: number, inc?: number) {
  if (!moving()) return;
  const { cap } = get();
  if (kmh !== undefined) aim.k = Math.round(clamp(kmh, cap.kmh) * 10) / 10;
  if (inc !== undefined) aim.i = Math.round(clamp(inc, cap.inc));
  show(); void chase();
}
export const STEP = { kmh: .5, inc: 1 } as const;
// Un toque en más (1) o en menos (-1).
export function nudge({ kmh, inc }: { kmh?: 1 | -1; inc?: 1 | -1 }) {
  const to = goingTo();
  if (kmh) want((to.kmh ?? 0) + kmh * STEP.kmh);
  if (inc) want(undefined, (to.inc ?? 0) + inc * STEP.inc);
}

async function chase() {
  if (chasing) return;
  chasing = true; const mine = turn, bad = (n: number) => { note(`La cinta no ha aceptado el cambio (${RESULT[n] ?? n}). Usa el mando.`); };
  while (mine === turn && moving() && (aim.i !== undefined || aim.k !== undefined)) {
    if (aim.i !== undefined) {
      const i = aim.i, n = await send(command.incline(i));
      if (mine !== turn) break;
      if (aim.i === i) delete aim.i;
      if (n === 1) { setI = i; setIAt = Date.now(); } else bad(n);
    } else {
      const to = aim.k ?? 0, now = recent() ? sentK : get().live.kmh ?? to, k = Math.round((now + clamp(to - now, [-STEP.kmh, STEP.kmh])) * 10) / 10;
      sentK = k; sentAt = Date.now(); const n = await send(command.speed(k));
      if (mine !== turn) break;
      if (n !== 1) { delete aim.k; bad(n); } else if (k === aim.k) delete aim.k; else await wait(800);
    }
    show();
  }
  chasing = false; if (mine !== turn && moving() && (aim.i !== undefined || aim.k !== undefined)) void chase();
  show();
}
