import { describe, expect, test } from 'vitest';
import { momentOf } from './moment.ts';
import type { MomentInput } from './moment.ts';

// Lo que se ve mientras caminas, según la sesión y la cinta. Sin pantalla.
const base: MomentInput = {
  run: { work: { n: 'Cuestas', why: '', t: [[3, 3, 0], [4, 4, 10], [3, 3.5, 2]] }, el: 200, paused: false, idle: false, at: 0 },
  belt: { linked: true, control: true, cut: false, kmh: 4, inc: 10, age: 500 }, auto: true, now: 1e6,
};
const at = (run: Partial<MomentInput['run']> = {}, belt: Partial<MomentInput['belt']> = {}, x: Partial<MomentInput> = {}) => momentOf({ ...base, ...x, run: { ...base.run, ...run }, belt: { ...base.belt, ...belt } });

test('en marcha enseña lo que marca la cinta y lo que queda para el cambio', () => { expect(at()).toMatchObject({ phase: 'go', kmh: 4, inc: 10, measured: true, zone: 'hard', left: 220, rest: 400, hint: 'Después, 3,5 km/h y 2 %' }); });
test('sin cinta conectada enseña lo que toca', () => { expect(at({}, { linked: false, control: false, kmh: undefined, inc: undefined })).toMatchObject({ phase: 'go', kmh: 4, inc: 10, measured: false }); });
test('los 10 segundos antes de un cambio, avisa', () => {
  expect(at({ el: 410 }).phase).toBe('soon'); expect(at({ el: 409.5 }).phase).toBe('go'); expect(at({ el: 410 })).toMatchObject({ left: 10, next: [3, 3.5, 2], itself: true, turn: { kmh: 'down', inc: 'down' } });
  expect(at({ el: 410 }, {}, { auto: false }).itself).toBe(false); expect(at({ el: 410 }, { control: false }).itself).toBe(false);
});
test('en el último tramo no hay cambio que avisar', () => { expect(at({ el: 595 }, { kmh: 3.5, inc: 2 })).toMatchObject({ phase: 'go', last: true, hint: 'Y terminas' }); });
test('en pausa y con la banda parada lo dice', () => { expect(at({ paused: true }).phase).toBe('held'); expect(at({ idle: true }, { kmh: 0 }).phase).toBe('wait'); });
describe('si se pierde la conexión', () => {
  test('manda sobre todo lo demás, también en pausa', () => { for (const r of [{}, { paused: true }, { el: 410 }, { idle: true }]) expect(at(r, { cut: true, linked: false, control: false }).phase).toBe('cut'); });
  test('enseña el último dato como viejo, no como actual', () => { expect(at({}, { cut: true, linked: false, control: false, age: 12000 })).toMatchObject({ kmh: 4, inc: 10, old: 12 }); });
});
test('si la cinta deja de mandar datos, los marca como viejos y no los da por buenos', () => { expect(at({}, { age: 7000 })).toMatchObject({ phase: 'go', old: 7, hint: 'Si no responde, usa el mando' }); expect(at({}, { age: 3000 }).old).toBe(0); });
describe('si no vas a lo que toca', () => {
  test('en automático, se está ajustando', () => { expect(at({ at: 1e6 - 5000 }, { kmh: 3 }).hint).toBe('Ajustando a 4,0 km/h y 10 %'); });
  test('si lo has cambiado tú, lo respeta', () => { expect(at({ at: 1e6 - 30000 }, { kmh: 3 }).hint).toBe('Este tramo, a tu ritmo'); });
  test('a mano, dice qué poner y con qué', () => { expect(at({}, { kmh: 3 }, { auto: false }).hint).toBe('Pon 4,0 km/h y 10 %'); expect(at({}, { kmh: 3, control: false }, { auto: false }).hint).toBe('Pon 4,0 km/h y 10 % con el mando'); });
});
test('todos los avisos caben en una línea de móvil', () => { for (const m of [at(), at({ at: 1e6 - 30000 }, { kmh: 3 }), at({}, { kmh: 3, control: false }, { auto: false }), at({}, { age: 7000 })]) expect(m.hint.length).toBeLessThanOrEqual(36); });
test('el esfuerzo que se ve al caminar cuenta el chaleco', () => { expect(at({}, { inc: 8 }).zone).toBe('mid'); expect(at({}, { inc: 8 }, { load: 1.1 }).zone).toBe('hard'); });
test('sabe si vas a lo que toca', () => { expect(at().off).toBe(false); expect(at({}, { inc: 6 }).off).toBe(true); expect(at({}, { linked: false, kmh: undefined, inc: undefined }).off).toBe(false); });
