// Conexión con la cinta: buscarla, leer sus datos y su ficha, y volver a conectar tras un corte.
import { account, sync } from './account.js';
import { $, dec, LIMIT, say, wait } from './base.js';
import { cap, cp, drawCtl, dropControl, inLine, owned, takeControl } from './control.js';
import { ledger } from './days.js';
import { draw, drawCard, status } from './header.js';
import { S } from './state.js';
import { keep, me } from './store.js';
import { tick } from './workout.js';

// ---------- Bluetooth: identificadores ----------
// Siempre como texto completo: algunos navegadores (Bluefy en iPhone) no aceptan números.
export const U = x => `0000${x}-0000-1000-8000-00805f9b34fb`;
const FTMS = U('1826'), INFO = U('180a');
const SERVICES = { [FTMS]: '1826 FTMS', [INFO]: '180a información', [U('fff0')]: 'fff0 propio de Urevo', [U('fee0')]: 'fee0 propio de Urevo' };
const FILTERS = [{ services: [FTMS] }, { namePrefix: 'URTM' }, { namePrefix: 'UREVO' }, { namePrefix: 'CyberPad' }];

// ---------- Datos de la cinta (característica 2ACD) ----------
// Los dos primeros bytes son indicadores: dicen qué campos vienen después, en este orden.
function decode(v) {
  const flags = v.getUint16(0, true), o = {};
  let p = 2;
  const has = b => flags >> b & 1;
  const take = n => {
    if (p + n > v.byteLength) throw new RangeError('mensaje incompleto');
    let x = 0;
    for (let i = 0; i < n; i++) x += v.getUint8(p + i) * 2 ** (8 * i);
    p += n;
    return x;
  };
  const signed = x => x > 32767 ? x - 65536 : x;
  try {
    if (!has(0)) o.kmh = take(2) / 100;
    if (has(1)) take(2);                                   // velocidad media
    if (has(2)) o.m = take(3);                             // metros
    if (has(3)) { const i = take(2); take(2); if (i !== 0x7fff) o.inc = signed(i) / 10; }
    if (has(4)) take(4);                                   // desnivel
    if (has(5)) take(1);                                   // ritmo
    if (has(6)) take(1);                                   // ritmo medio
    if (has(7)) { const k = take(2); take(3); if (k !== 0xffff) o.kcal = k; }
    if (has(8)) take(1);                                   // pulso
    if (has(9)) take(1);                                   // MET
    if (has(10)) o.s = take(2);                            // segundos
    if (has(11)) take(2);                                  // tiempo restante
    if (has(12)) take(4);                                  // fuerza y potencia
    if (has(13)) o.steps = take(3);                        // pasos
  } catch (e) { if (!(e instanceof RangeError)) throw e; } // se queda con lo que sí llegó
  return o;
}
const hex = v => [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)].map(b => b.toString(16).padStart(2, '0')).join(' ');
export function packet(v) {
  S.lastPacket = Date.now();
  Object.assign(S.live, decode(v));
  S.card[S.live.kmh > 0 ? 'Mensaje en marcha (2acd)' : 'Mensaje parada (2acd)'] = hex(v);
  if (!S.demo) ledger();
  draw(); drawCard(); drawCtl();
  if (S.run && document.hidden) tick();                      // con la ventana tapada el navegador frena los temporizadores, pero no los mensajes de la cinta
}

// ---------- Conexión ----------
export let device, wanted = false, busy = false, lock;
export async function awake() {
  try { navigator.bluetooth.setScreenDimEnabled?.(true); } catch {}  // Bluefy: mantiene la pantalla encendida
  try { lock = await navigator.wakeLock?.request('screen'); } catch {}
}

async function open() {
  const gatt = await Promise.race([device.gatt.connect(), wait(12000).then(() => { throw new Error('tiempo agotado'); })]);
  let ftms;
  try { ftms = await gatt.getPrimaryService(FTMS); }
  catch (e) { if (gatt.connected) e.noFtms = true; throw e; }

  S.counted = false;
  if (account) { S.hold = Date.now() + 6000; sync().finally(() => { S.hold = 0; }); }
  const data = await ftms.getCharacteristic(U('2acd'));
  data.addEventListener('characteristicvaluechanged', e => packet(e.target.value));
  await data.startNotifications();
  $('lost').hidden = $('all').hidden = S.linked = true; me.seen = me.on = true; me.name = device.name || ''; keep();
  say(''); status();
  await takeControl(ftms);
  await profile(gatt, ftms);
}

// Lecturas de una en una: el Bluetooth no admite varias a la vez.
async function profile(gatt, ftms) {
  S.card = { Nombre: device.name || 'sin nombre' };
  const read = async (service, id, label, f) => {
    try { S.card[label] = f(await inLine(async () => (await service.getCharacteristic(U(id))).readValue())); } catch { S.card[label] = 'no disponible'; }
    drawCard();
  };
  const text = v => new TextDecoder().decode(v).replace(/\0/g, '').trim();
  try {
    const info = await inLine(() => gatt.getPrimaryService(INFO));
    await read(info, '2a24', 'Modelo', text);
    await read(info, '2a26', 'Firmware', text);
  } catch { S.card.Modelo = 'no disponible'; }
  await read(ftms, '2acc', 'Funciones (2acc)', hex);
  const range = (unit, div, key) => v => {
    cap[key] = [Math.max(LIMIT[key][0], v.getInt16(0, true) / div), Math.min(LIMIT[key][1], v.getInt16(2, true) / div)];
    return `${dec(v.getInt16(0, true) / div, 1)} a ${dec(v.getInt16(2, true) / div, 1)} ${unit}, pasos de ${dec(v.getUint16(4, true) / div, 1)}`;
  };
  await read(ftms, '2ad4', 'Velocidad', range('km/h', 100, 'kmh'));
  await read(ftms, '2ad5', 'Inclinación', range('%', 10, 'inc'));
  const found = [];
  for (const [id, label] of Object.entries(SERVICES)) { try { await inLine(() => gatt.getPrimaryService(id)); found.push(label); } catch {} }
  S.card.Servicios = found.join(', ');
  S.card['Control (2ad9)'] = !cp ? 'no' : owned ? 'sí, concedido' : 'sí, pero no concedido';
  drawCard();
}

async function tryOpen(times, text) {
  for (let i = 1; i <= times && wanted; i++) {
    say(`${text} Intento ${i} de ${times}.`);
    try { await open(); return true; }
    catch (e) {
      if (e.noFtms) { $('all').hidden = false; finish('Conecta, pero no ofrece el servicio estándar FTMS. ¿Has elegido la cinta y no otro aparato?'); return false; }
      try { device.gatt.disconnect(); } catch {}
      if (i < times) await wait(1500);
    }
  }
  return false;
}

export function finish(text) {
  wanted = S.linked = false; dropControl();
  if (!S.run) lock?.release?.().catch(() => {});
  clearInterval(S.demo); S.demo = null;
  try { device?.gatt.disconnect(); } catch {}
  S.live = {}; draw();
  $('demo').textContent = 'Ver demo';
  say(text);
  if (S.dirty) { keep(); sync(); }                           // el siguiente aparato en conectar sabrá por dónde iba la cinta
}

async function dropped() {
  if (!wanted) return;
  if (S.live.kmh > 0) $('lost').hidden = false;
  delete S.live.kmh; S.linked = false; dropControl(); draw();
  if (busy) return;                                        // ya hay una conexión en curso: ella sigue
  busy = true;
  const ok = await tryOpen(20, 'Conexión perdida, reconectando.');
  busy = false;
  if (ok && wanted && !device.gatt.connected) return dropped();   // se cortó otra vez mientras leía la ficha
  if (!ok && wanted) finish('No he podido reconectar. Acércate a la cinta y pulsa Conectar.');
}

export function whyNot() {
  if (/iPhone|iPad/.test(navigator.userAgent)) return 'En el iPhone, la cinta solo se conecta desde la app Bluefy. Pulsa Conectar para copiar la dirección y ábrela allí.';
  return 'Este navegador no permite Bluetooth aquí. Abre la página con Chrome o Edge, en Android o en el ordenador.';
}

async function connect(any) {
  if (busy) return;
  if (S.demo) finish('');
  if (!navigator.bluetooth) {
    say(whyNot());
    if (/iPhone|iPad/.test(navigator.userAgent)) navigator.clipboard?.writeText(location.origin + location.pathname).then(() => say('Dirección copiada. Pégala en la app Bluefy para conectar la cinta.'), () => {});   // instalada no hay barra de la que copiarla
    return;
  }
  busy = true;
  try {
    const extra = { optionalServices: Object.keys(SERVICES) };
    const d = await navigator.bluetooth.requestDevice(any ? { acceptAllDevices: true, ...extra } : { filters: FILTERS, ...extra });
    if (d !== device) { device = d; d.addEventListener('gattserverdisconnected', dropped); }
    wanted = true; S.live = {}; draw(); awake();
    if (!await tryOpen(3, 'Conectando.') && wanted) finish('La cinta no responde. Comprueba que la app de Urevo está cerrada y que la cinta está encendida, y prueba otra vez.');
  } catch (e) {
    // Bluefy puede rechazar con un número suelto o sin mensaje, por ejemplo al cancelar la lista.
    if (/adapter/i.test(e?.message)) say('No encuentro el Bluetooth de este aparato. Actívalo y prueba otra vez.');
    else if (e?.name === 'NotFoundError' || !e?.message) { $('all').hidden = false; say('No se ha elegido ninguna cinta. Si no salía en la lista, prueba a ver todos los aparatos.'); }
    else if (e?.name === 'SecurityError') say('Esta vista previa bloquea el Bluetooth. Abre el archivo directamente en Chrome.');
    else say(`No se ha podido buscar: ${e?.message || e}. Comprueba que el Bluetooth está encendido.`);
  } finally { busy = false; }
  if (wanted && device && !device.gatt.connected) dropped();
}

// Chrome no deja conectar con una cinta recordada hasta que vuelve a oír su anuncio: espera a oírlo, 15 s como mucho.
async function heard(d) {
  const stop = new AbortController();
  try { await new Promise((ok, no) => { d.addEventListener('advertisementreceived', ok, { once: true }); setTimeout(ok, 15000); d.watchAdvertisements({ signal: stop.signal }).catch(no); }); } catch {}
  stop.abort();
}

// Al recargar, si el navegador recuerda la cinta, vuelve a conectar sin preguntar. Conectar no mueve la banda.
export async function again() {
  const hint = () => { if (S.run && !wanted) say('Sesión recuperada. Pulsa Conectar para seguir con la cinta.'); };
  if (!me.on || busy || wanted || S.demo) return hint();
  try {
    const known = await navigator.bluetooth.getDevices(), d = known.find(x => x.name === me.name) || (known.length === 1 ? known[0] : null);
    if (!d || busy || wanted) return hint();
    device = d; d.addEventListener('gattserverdisconnected', dropped);
    wanted = busy = true; status();
    const listen = !!d.watchAdvertisements; let ok = await tryOpen(listen ? 1 : 2, 'Reconectando.');
    if (!ok && listen && wanted) { say('Buscando la cinta…'); await heard(d); ok = await tryOpen(2, 'Reconectando.'); }
    busy = false;
    if (ok && wanted && !device.gatt.connected) dropped(); else if (!ok && wanted) { finish('Pulsa Conectar para seguir.'); hint(); }
  } catch { busy = false; hint(); }                        // navegador sin getDevices
}

export function init() {
  document.addEventListener('visibilitychange', () => { if ((wanted || S.run) && !document.hidden) awake(); });
  $('go').onclick = () => {
    if (S.demo) $('demo').click(); else if (wanted) { me.on = false; keep(); $('lost').hidden = true; finish(S.live.kmh > 0 ? 'Desconectada. La cinta sigue en marcha: contrólala con el mando.' : ''); } else connect(false);
  };
  $('all').onclick = () => { if (!wanted) connect(true); };
  if (navigator.bluetooth && !navigator.bluetooth.getDevices && !/iPhone|iPad|Android/.test(navigator.userAgent)) {
    const edge = /Edg\//.test(navigator.userAgent); $('flag').hidden = false;
    $('flag').textContent = `${edge ? 'Edge' : 'Chrome'} olvida la cinta al recargar la página. Para que se reconecte sola, abre ${edge ? 'edge' : 'chrome'}://flags/#enable-web-bluetooth-new-permissions-backend, elige Enabled y reinicia el navegador.`;
  }
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('card').textContent); $('copy').textContent = 'Copiada'; }
    catch { getSelection().selectAllChildren($('card')); $('copy').textContent = 'Seleccionada: cópiala'; }
    setTimeout(() => { $('copy').textContent = 'Copiar ficha'; }, 2000);
  };
  setInterval(() => {
    if (S.linked && !busy) say(S.live.kmh > 0 && Date.now() - S.lastPacket > 6000 ? 'La cinta ha dejado de enviar datos. Si no responde, usa el mando.' : '');
    drawCtl();
  }, 1000);
}
