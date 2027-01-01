// Cinta simulada. Sustituye a navigator.bluetooth, así que la web habla con ella sin saberlo y ninguna orden sale del navegador.
// Habla FTMS como la de verdad: cuenta, obedece lo que se le escribe en 2AD9 y contesta. Cómo usarla: docs/bluetooth.md.
// La cargan las pruebas y el servidor de desarrollo. Nunca se publica: build.js no la incluye y una prueba lo comprueba.
//
// Se maneja con window.belt:
//   auto: manda un mensaje cada medio segundo. goal, goalInc: velocidad y cuesta a las que va.
//   deaf: no obedece. silent: no contesta. refuse: resultado con el que contesta (1 es correcto). starts: false, no arranca.
//   far: no deja conectar. cut(): corta el Bluetooth. orders: todo lo que ha recibido.
(() => {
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
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => d, getDevices: async () => [] } });
})();
