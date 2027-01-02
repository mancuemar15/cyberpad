import { describe, expect, test } from 'vitest';
import { answer, half, sayAnswer } from './progress.ts';
import type { Done } from './progress.ts';

const run: Done = { work: { n: 'Intervalos', why: '', t: [[30, 4, 2]] }, sec: 1800, custom: false, i: 3 }, easy: Done = { ...run, i: 5 }, me = { i: 3, off: 0, seed: 7, steep: null }, dare: Done = { ...run, work: { ...run.work, route: true, real: false } };
test('con menos de la mitad no cuenta ni ajusta nada', () => { const short = { ...run, sec: 800 }; expect(half(short)).toBe(false); expect(answer(me, short, 1)).toEqual(me); expect(sayAnswer(short)).toBe('Se guarda con la sesión.'); });
describe('cada clase de sesión se ajusta aparte', () => {
  test('la respuesta de un día duro no toca los suaves, ni al revés', () => { expect(answer(me, run, 1)).toEqual({ ...me, steep: 1 }); expect(answer(me, run, -1)).toMatchObject({ off: 0, steep: -1 }); expect(answer({ ...me, steep: 4 }, easy, 1)).toMatchObject({ off: 1, steep: 4 }); });
  test('parten de la dureza que ya había', () => { expect(answer({ ...me, off: 2 }, run, 1)).toMatchObject({ off: 2, steep: 3 }); expect(answer({ ...me, off: 1 }, run, -1)).toMatchObject({ off: 1, steep: 0 }); });
  test('un reto es un día duro; una ruta real no ajusta; un entreno pegado, como los suaves', () => { expect(answer(me, dare, 1)).toMatchObject({ off: 0, steep: 1 }); expect(answer(me, { ...dare, work: { ...dare.work, real: true } }, 1)).toEqual(me); expect(answer(me, { ...run, custom: true }, 1)).toMatchObject({ off: 1, steep: null }); });
  test('suben hasta el tope y no más', () => { expect(answer({ ...me, steep: 6 }, run, 1).steep).toBe(6); expect(answer({ ...me, steep: -3 }, run, -1).steep).toBe(-3); expect(answer({ ...me, off: 2 }, easy, 1).off).toBe(2); });
});
test('alargar la sesión no sube lo que hace falta para que cuente', () => { const long: Done = { work: { n: 'Base', why: '', t: [[75, 4, 2]], more: 45 }, sec: 1000, custom: false, i: 0 }; expect(half(long)).toBe(true); expect(half({ ...long, sec: 800 })).toBe(false); });
describe('si se ha cambiado de nivel a mitad', () => {
  const t = [[30, 4, 10]] as const, with_ = (inc: number): Done => ({ ...run, work: { ...run.work, t: [[30, 4, inc]] }, plan: t });
  test('subido y bien: la próxima sale ya así, con un tope de dos puntos', () => { expect(answer(me, with_(12), 0).steep).toBe(2); expect(answer(me, with_(14), 0).steep).toBe(2); expect(answer(me, with_(12), 1).steep).toBe(3); });
  test('subido y muy duro: se queda como estaba, porque lo previsto iba bien', () => { expect(answer(me, with_(12), -1).steep).toBe(0); });
  test('bajado: la próxima baja un punto, no todo lo de un mal día', () => { expect(answer(me, with_(6), 0).steep).toBe(-1); expect(answer(me, with_(6), -1).steep).toBe(-2); expect(answer(me, with_(6), 1).steep).toBe(0); });
  test('y lo dice', () => { expect(sayAnswer(with_(12))).toBe('Has subido de nivel. «En su punto» lo deja así para la próxima; «Muy duro» vuelve a lo de antes.'); expect(sayAnswer(with_(6))).toBe('Has bajado de nivel. «En su punto» baja un punto la próxima; «Fácil» la deja como estaba.'); });
});
