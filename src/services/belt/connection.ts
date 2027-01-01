// Conexión con la cinta: buscarla, leer sus datos y su ficha, y volver a conectar tras un corte. Cómo va: docs/bluetooth.md.
import { dec } from '../../domain/format.ts';
import type { Live } from '../../domain/ftms.ts';
import { decode, hex } from '../../domain/ftms.ts';
import { LIMIT } from '../../domain/limits.ts';
import { isIn, sync } from '../account/sync.ts';
import { change, keep } from '../storage/save.ts';
import { me } from '../storage/state.ts';
import { runs } from '../workout/state.ts';
import { awake, rest } from './awake.ts';
import { dropControl, inLine, show, takeControl } from './control.ts';
import { FILTERS, FTMS, INFO, SERVICES, U, wait } from './gatt.ts';
import { ledger, waitFor } from './ledger.ts';
import { addToCard, belt, say } from './state.ts';

const ios = () => /iPhone|iPad/.test(navigator.userAgent), get = () => belt.getState(), set = belt.setState;
const ADVICE = 'Antes de conectar, enciende la cinta y cierra la app de Urevo.';
let device: BluetoothDevice | null = null;
const attached = () => !!device?.gatt?.connected;
class NotATreadmill extends Error {}

export function packet(v: DataView) {
  const live: Live = { ...get().live, ...decode(v) };
  set({ live, lastPacket: Date.now() }); addToCard({ [(live.kmh ?? 0) > 0 ? 'Mensaje en marcha (2acd)' : 'Mensaje parada (2acd)']: hex(v) });
  if (!get().demo) ledger(live);
  show();
}

async function open() {
  const gatt = await Promise.race([device?.gatt?.connect(), wait(12000).then(() => { throw new Error('tiempo agotado'); })]); if (!gatt) throw new Error('sin aparato');
  let ftms: BluetoothRemoteGATTService;
  try { ftms = await gatt.getPrimaryService(FTMS); }
  catch (e) { if (gatt.connected) throw new NotATreadmill(); throw e; }

  waitFor(isIn() ? sync() : null);
  const data = await ftms.getCharacteristic(U('2acd'));
  data.addEventListener('characteristicvaluechanged', e => { const v = (e.target as BluetoothRemoteGATTCharacteristic).value; if (v) packet(v); });
  const { kmh: _, ...live } = get().live; set({ live });   // la velocidad de antes del corte ya no vale
  await data.startNotifications();
  set({ linked: true, cut: false, pickAny: false }); change({ seen: true, on: true, name: device?.name ?? '' });
  say('');
  await takeControl(ftms);
  await profile(gatt, ftms);
}

// Lecturas de una en una: el Bluetooth no admite varias a la vez.
async function profile(gatt: BluetoothRemoteGATTServer, ftms: BluetoothRemoteGATTService) {
  const orders = get().card['Últimas órdenes']; set({ card: { Nombre: device?.name ?? 'sin nombre', ...orders && { 'Últimas órdenes': orders } } });
  const read = async (service: BluetoothRemoteGATTService, id: string, label: string, f: (v: DataView) => string) => {
    let text = 'no disponible'; try { text = f(await inLine(async () => (await service.getCharacteristic(U(id))).readValue())); } catch { /* la cinta no lo tiene */ }
    addToCard({ [label]: text });
  };
  const text = (v: DataView) => new TextDecoder().decode(v).replaceAll('\0', '').trim();
  const range = (key: 'kmh' | 'inc', unit: string, div: number) => (v: DataView) => {
    const low = v.getInt16(0, true) / div, high = v.getInt16(2, true) / div;
    set(s => ({ cap: { ...s.cap, [key]: [Math.max(LIMIT[key][0], low), Math.min(LIMIT[key][1], high)] } }));
    return `${dec(low, 1)} a ${dec(high, 1)} ${unit}, pasos de ${dec(v.getUint16(4, true) / div, 1)}`;
  };
  try {
    const info = await inLine(() => gatt.getPrimaryService(INFO));
    await read(info, '2a24', 'Modelo', text);
    await read(info, '2a26', 'Firmware', text);
  } catch { addToCard({ Modelo: 'no disponible' }); }
  await read(ftms, '2acc', 'Funciones (2acc)', hex);
  await read(ftms, '2ad4', 'Velocidad', range('kmh', 'km/h', 100));
  await read(ftms, '2ad5', 'Inclinación', range('inc', '%', 10));
  const found: string[] = [];
  for (const [id, label] of Object.entries(SERVICES)) { try { await inLine(() => gatt.getPrimaryService(id)); found.push(label); } catch { /* no lo ofrece */ } }
  const { control, owned } = get(); addToCard({ Servicios: found.join(', '), 'Control (2ad9)': !control ? 'no' : owned ? 'sí, concedido' : 'sí, pero no concedido' });
}

let hurry = () => {};
async function tryOpen(times: number, text: string) {
  for (let i = 1; i <= times && get().wanted; i++) {
    say(`${text} Intento ${i} de ${times}.`);
    try { await open(); return true; }
    catch (e) {
      if (e instanceof NotATreadmill) { set({ pickAny: true }); finish('Conecta, pero no ofrece el servicio estándar FTMS. ¿Has elegido la cinta y no otro aparato?'); return false; }
      try { device?.gatt?.disconnect(); } catch { /* ya estaba cortada */ }
      if (i < times) await Promise.race([wait(1500), new Promise<void>(ok => { hurry = ok; })]);
    }
  }
  return false;
}

export function finish(text: string) {
  set(s => ({ wanted: false, linked: false, live: s.cut ? s.live : {} })); dropControl();   // tras un corte se conserva el último dato, que se enseña como viejo
  if (!runs.getState().run) rest();
  try { device?.gatt?.disconnect(); } catch { /* ya estaba cortada */ }
  say(text);
  keep(); void sync();                                     // el siguiente aparato en conectar sabrá por dónde iba la cinta
}

async function dropped() {
  const s = get(); if (!s.wanted) return;
  set({ linked: false, cut: s.cut || s.live.kmh !== 0 || !!runs.getState().run }); dropControl();
  if (s.busy) return;                                      // ya hay una conexión en curso: ella sigue
  set({ busy: true });
  const ok = await tryOpen(20, 'Reconectando.');
  set({ busy: false });
  if (ok && get().wanted && !attached()) { void dropped(); return; }   // se cortó otra vez mientras leía la ficha
  if (!ok && get().wanted) finish('No he podido reconectar. Acércate a la cinta y pulsa Conectar.');
}

export const whyNot = () => ios() ? 'En el iPhone, la cinta solo se conecta desde la app Bluefy. Pulsa Conectar para copiar la dirección y ábrela allí.'
  : 'Este navegador no permite Bluetooth aquí. Abre la página con Chrome o Edge, en Android o en el ordenador.';

const use = (d: BluetoothDevice) => { if (d === device) return; device = d; d.addEventListener('gattserverdisconnected', () => void dropped()); };
// any: enseñar todos los aparatos, no solo los que parecen una cinta.
export async function connect(any = false) {
  if (get().busy || get().wanted) return;
  if (!navigator.bluetooth) {
    say(whyNot());
    if (ios()) await navigator.clipboard?.writeText(location.origin + location.pathname).then(() => { say('Dirección copiada. Pégala en la app Bluefy para conectar la cinta.'); }, () => null);   // instalada no hay barra de la que copiarla
    return;
  }
  set({ busy: true });
  try {
    const optionalServices = Object.keys(SERVICES);
    use(await navigator.bluetooth.requestDevice(any ? { acceptAllDevices: true, optionalServices } : { filters: FILTERS, optionalServices }));
    set({ wanted: true, live: {} }); void awake();
    if (!await tryOpen(3, 'Conectando.') && get().wanted) finish('La cinta no responde. Comprueba que la app de Urevo está cerrada y que la cinta está encendida, y prueba otra vez.');
  } catch (e) {
    const { name, message } = e instanceof Error ? e : { name: '', message: '' };   // Bluefy puede rechazar con un número suelto o sin mensaje, por ejemplo al cancelar la lista
    if (/adapter/i.test(message)) say('No encuentro el Bluetooth de este aparato. Actívalo y prueba otra vez.');
    else if (name === 'NotFoundError' || !message) { set({ pickAny: true }); say('No se ha elegido ninguna cinta. Si no salía en la lista, prueba a ver todos los aparatos.'); }
    else if (name === 'SecurityError') say('Esta vista previa bloquea el Bluetooth. Abre el archivo directamente en Chrome.');
    else say(`No se ha podido buscar: ${message}. Comprueba que el Bluetooth está encendido.`);
  } finally { set({ busy: false }); }
  if (get().wanted && !attached()) void dropped();
}

export function disconnect() {
  const moving = (get().live.kmh ?? 0) > 0; set({ cut: false }); change({ on: false });
  finish(moving ? 'Desconectada. La cinta sigue en marcha: contrólala con el mando.' : '');
}
// Tras un corte: no esperar al siguiente intento, o volver a elegir la cinta si ya se habían acabado.
export function retry() { if (get().wanted) hurry(); else void connect(); }
// Tras un corte: seguir la sesión con el mando. Sigue intentando reconectar por detrás.
export const carryOn = () => { set({ cut: false }); };

// Chrome no deja conectar con una cinta recordada hasta que vuelve a oír su anuncio: espera a oírlo, 15 s como mucho.
async function heard(d: BluetoothDevice) {
  const stop = new AbortController();
  try { await new Promise<void>((ok, no) => { d.addEventListener('advertisementreceived', () => { ok(); }, { once: true }); setTimeout(ok, 15000); d.watchAdvertisements({ signal: stop.signal }).catch(no); }); } catch { /* se intenta igual */ }
  stop.abort();
}

// Al recargar, si el navegador recuerda la cinta, vuelve a conectar sin preguntar. Conectar no mueve la banda.
export async function again() {
  const hint = () => { const { run } = runs.getState(); if (run && !run.over && !get().wanted) say('Sesión recuperada. Pulsa Conectar para seguir con la cinta.'); }, taken = () => get().busy || get().wanted;
  if (!me().on || taken() || get().demo) { hint(); return; }
  try {
    const known = await navigator.bluetooth.getDevices?.() ?? [], d = known.find(x => x.name === me().name) ?? (known.length === 1 ? known[0] : undefined);
    if (!d || taken()) { hint(); return; }
    use(d); set({ wanted: true, busy: true });
    const listen = 'watchAdvertisements' in d; let ok = await tryOpen(listen ? 1 : 2, 'Reconectando.');
    if (!ok && listen && get().wanted) { say('Buscando la cinta…'); await heard(d); ok = await tryOpen(2, 'Reconectando.'); }
    set({ busy: false });
    if (ok && get().wanted && !attached()) void dropped(); else if (!ok && get().wanted) { finish('Pulsa Conectar para seguir.'); hint(); }
  } catch { set({ busy: false }); hint(); }                // navegador sin getDevices
}

// Lo primero que se dice al abrir.
export function greet() {
  const { wanted, demo } = get(); if (demo) return;
  if (!navigator.bluetooth) say(whyNot()); else if (!me().seen && !wanted) say(ADVICE); else void again();
}

export function init() {
  document.addEventListener('visibilitychange', () => { if ((get().wanted || runs.getState().run) && !document.hidden) void awake(); });
  setInterval(() => {
    const { linked, busy, live, lastPacket } = get();
    if (linked && !busy) say((live.kmh ?? 0) > 0 && Date.now() - lastPacket > 6000 ? 'La cinta ha dejado de enviar datos. Si no responde, usa el mando.' : '');
    show();
  }, 1000);
}
