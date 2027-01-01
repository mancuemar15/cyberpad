// Demo: fabrica mensajes como los de la cinta, que pasan por el mismo decodificador.
import { $, say } from './base.js';
import { busy, finish, packet, wanted } from './bluetooth.js';
import { drawCard } from './header.js';
import { S } from './state.js';

export function init() {
  $('demo').onclick = () => {
    if (S.demo) { finish(''); S.card = {}; drawCard(); return; }
    if (wanted || busy) return;
    let s = 754, m = 580, k = 48, st = 1130;
    const tick = () => {
      s++; const inc = Math.round(5 + 4 * Math.sin(s / 9)), kmh = 3.2 + .4 * Math.sin(s / 13);
      m += kmh / 3.6; k += .07; st += 1.7;
      const v = new DataView(new ArrayBuffer(26));
      v.setUint16(0, 0x259c, true); v.setUint16(2, Math.round(kmh * 100), true);
      v.setUint16(4, Math.round(m), true); v.setInt16(7, inc * 10, true);
      v.setUint16(15, Math.round(k), true); v.setUint16(21, s, true); v.setUint16(23, Math.round(st), true);
      packet(v);
    };
    S.card = { Nombre: 'demo, datos inventados' };
    S.demo = setInterval(tick, 1000); tick(); scrollTo(0, 0);
    $('demo').textContent = 'Salir de la demo'; say('');
  };
}
