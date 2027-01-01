// Demo: fabrica mensajes como los de la cinta, que pasan por el mismo decodificador.
import { packet } from './connection.ts';
import { belt, say } from './state.ts';

let timer = 0;
export function toggleDemo() {
  const { demo, wanted, busy } = belt.getState();
  if (demo) { clearInterval(timer); belt.setState({ demo: false, live: {}, card: {} }); return; }
  if (wanted || busy) return;
  let s = 754, m = 580, k = 48, n = 1130;
  const tick = () => {
    s++; const inc = Math.round(5 + 4 * Math.sin(s / 9)), kmh = 3.2 + .4 * Math.sin(s / 13);
    m += kmh / 3.6; k += .07; n += 1.7;
    const v = new DataView(new ArrayBuffer(26));
    v.setUint16(0, 0x259c, true); v.setUint16(2, Math.round(kmh * 100), true);
    v.setUint16(4, Math.round(m), true); v.setInt16(7, inc * 10, true);
    v.setUint16(15, Math.round(k), true); v.setUint16(21, s, true); v.setUint16(23, Math.round(n), true);
    packet(v);
  };
  belt.setState({ demo: true, card: { Nombre: 'demo, datos inventados' } }); say(''); tick(); timer = window.setInterval(tick, 1000);
}
