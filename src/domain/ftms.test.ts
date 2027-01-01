import { expect, test } from 'vitest';
import { command, decode } from './ftms.ts';

const bytes = (...x: number[]) => new DataView(new Uint8Array(x).buffer);

// Son los mismos bytes que se comprobaron con la cinta de verdad. Cambiarlos está prohibido: AGENTS.md.
test('las órdenes que entiende la cinta', () => {
  expect(command.ask).toEqual([0]); expect(command.start).toEqual([7]); expect(command.stop).toEqual([8, 1]); expect(command.pause).toEqual([8, 2]);
  expect(command.speed(3.5)).toEqual([2, 0x5e, 0x01]); expect(command.speed(6)).toEqual([2, 0x58, 0x02]); expect(command.incline(1)).toEqual([3, 10, 0]); expect(command.incline(14)).toEqual([3, 140, 0]);
});
test('lee velocidad, distancia, cuesta, tiempo y pasos', () => {
  const v = new DataView(new ArrayBuffer(20)); v.setUint16(0, 1 << 2 | 1 << 3 | 1 << 10 | 1 << 13, true); v.setUint16(2, 350, true); v.setUint16(4, 760, true); v.setInt16(7, 100, true); v.setUint16(11, 700, true); v.setUint16(13, 1210, true);
  expect(decode(v)).toEqual({ kmh: 3.5, m: 760, inc: 10, s: 700, steps: 1210 });
});
test('un mensaje cortado da lo que sí llegó, y lo que la cinta marca como desconocido no cuenta', () => {
  expect(decode(bytes(4, 0, 94, 1))).toEqual({ kmh: 3.5 }); const v = new DataView(new ArrayBuffer(8)); v.setUint16(0, 1 << 3, true); v.setUint16(4, 0x7fff, true); expect(decode(v)).toEqual({ kmh: 0 });
});
