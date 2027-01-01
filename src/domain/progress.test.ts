import { describe, expect, test } from 'vitest';
import { advance, outdoors, resultOf } from './progress.ts';
import type { Done } from './progress.ts';

const run: Done = { work: { n: 'Base', why: '', t: [[30, 4, 2]] }, sec: 1800, custom: false, i: 3 }, me = { i: 3, off: 0, seed: 7, steep: null };

const base = { ...me, i: 5 }, easy: Done = { ...run, i: 5 };
test('terminar la sesión que tocaba avanza el plan, y la respuesta ajusta la dureza', () => { expect(advance(base, easy, 1)).toEqual({ i: 6, off: 1, seed: 7, steep: null }); expect(advance(base, easy, -1)).toEqual({ i: 6, off: -1, seed: 7, steep: null }); });
test('con menos de la mitad, sigue pendiente', () => { expect(advance(me, { ...run, sec: 800 }, 1)).toEqual(me); expect(resultOf(me, { ...run, sec: 800 })).toMatch(/sigue pendiente/); });
test('hacer otra sesión del plan o un entreno pegado no avanza', () => { expect(advance(me, { ...run, i: 8 }, 0)).toEqual({ ...me, steep: 0 }); expect(advance(me, { ...run, custom: true }, 0)).toEqual(me); });
test('una ruta vale por la sesión dura o larga que tocaba, y no por la suave', () => {
  const route: Done = { ...run, work: { ...run.work, route: true, real: true } }; expect(advance(me, route, 1)).toEqual({ i: 4, off: 0, seed: 7, steep: null }); expect(advance({ ...me, i: 2 }, route, 0).i).toBe(2); expect(resultOf(me, route)).toMatch(/Intervalos/);
});
test('media hora trabajando vale por el paseo', () => { const desk: Done = { ...run, work: { ...run.work, desk: true } }; expect(advance({ ...me, i: 2 }, desk, 0).i).toBe(3); expect(advance(me, desk, 0).i).toBe(3); });
test('al acabar las cuatro semanas empieza otra vuelta, un punto más dura y con otro recorrido', () => { expect(advance({ i: 19, off: 0, seed: 7, steep: null }, { ...run, i: 19 }, 0)).toEqual({ i: 0, off: 1, seed: 8, steep: null }); expect(advance({ i: 19, off: 2, seed: 7, steep: null }, { ...run, i: 19 }, 1).off).toBe(2); });

describe('los días duros se ajustan aparte', () => {
  const dare: Done = { ...run, work: { ...run.work, route: true, real: false } };
  test('su respuesta no toca las sesiones suaves, ni la de las suaves a ellos', () => {
    expect(advance(me, run, 1)).toEqual({ i: 4, off: 0, seed: 7, steep: 1 }); expect(advance({ ...me, i: 1 }, { ...run, i: 1 }, -1)).toMatchObject({ off: 0, steep: -1 });
    expect(advance({ ...base, steep: 4 }, easy, 1)).toMatchObject({ off: 1, steep: 4 }); expect(advance({ ...me, i: 4, steep: 4 }, { ...run, i: 4 }, 1)).toMatchObject({ off: 1, steep: 4 });
  });
  test('parten de la dureza que ya había', () => { expect(advance({ ...me, off: 2 }, run, 1)).toMatchObject({ off: 2, steep: 3 }); expect(advance({ ...me, off: 1 }, run, -1)).toMatchObject({ off: 1, steep: 0 }); });
  test('un reto cuenta como día duro, y un entreno pegado no', () => { expect(advance(me, dare, 1)).toMatchObject({ off: 0, steep: 1 }); expect(advance(me, { ...run, custom: true }, 1)).toMatchObject({ off: 1, steep: null }); });
  test('suben hasta el tope y no más', () => { expect(advance({ ...me, steep: 6 }, run, 1).steep).toBe(6); expect(advance({ ...me, steep: -3 }, run, -1).steep).toBe(-3); });
  test('en otra vuelta del plan también suben un punto', () => { expect(advance({ ...me, i: 19, steep: 2 }, { ...run, i: 19 }, 0)).toEqual({ i: 0, off: 1, seed: 8, steep: 3 }); });
});
describe('la ruta larga hecha fuera', () => {
  test('pasa a la siguiente sin cambiar la dureza', () => { expect(outdoors({ i: 4, off: 1, seed: 7, steep: 3 })).toEqual({ i: 5, off: 1, seed: 7, steep: 3 }); });
  test('si era la última, empieza otra vuelta', () => { expect(outdoors({ i: 19, off: 1, seed: 7, steep: 3 })).toEqual({ i: 0, off: 2, seed: 8, steep: 4 }); });
  test('solo vale por la ruta larga', () => { expect(outdoors({ i: 3, off: 1, seed: 7, steep: null })).toEqual({ i: 3, off: 1, seed: 7, steep: null }); });
});
