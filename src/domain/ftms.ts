// El idioma de la cinta: FTMS, el estándar de Bluetooth para máquinas de fitness. Solo traduce; enviar es cosa de services/belt.
// Estos bytes están comprobados con la cinta de verdad. No se cambian.
export const command = {
  ask: [0x00], start: [0x07], stop: [0x08, 0x01], pause: [0x08, 0x02],
  speed: (kmh: number) => { const x = Math.round(kmh * 100); return [0x02, x & 255, x >> 8]; },
  incline: (inc: number) => [0x03, inc * 10 & 255, inc * 10 >> 8],
};

export interface Live { kmh?: number; inc?: number; m?: number; s?: number; steps?: number; kcal?: number }

// Característica 2ACD. Los dos primeros bytes son indicadores: dicen qué campos vienen después, en este orden.
export function decode(v: DataView): Live {
  const flags = v.getUint16(0, true), o: Live = {};
  let p = 2;
  const has = (b: number) => flags >> b & 1, signed = (x: number) => x > 32767 ? x - 65536 : x;
  const take = (n: number) => {
    if (p + n > v.byteLength) throw new RangeError('mensaje incompleto');
    let x = 0; for (let i = 0; i < n; i++) x += v.getUint8(p + i) * 2 ** (8 * i);
    p += n; return x;
  };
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
export const hex = (v: DataView) => [...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)].map(b => b.toString(16).padStart(2, '0')).join(' ');
