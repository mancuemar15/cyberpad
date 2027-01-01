import { expect, test } from 'vitest';
import { advance, resultOf } from './progress.ts';
import type { Done } from './progress.ts';

const run: Done = { work: { n: 'Base', why: '', t: [[30, 4, 2]] }, sec: 1800, custom: false, i: 3 }, me = { i: 3, off: 0, seed: 7 };

test('terminar la sesión que tocaba avanza el plan, y la respuesta ajusta la dureza', () => { expect(advance(me, run, 1)).toEqual({ i: 4, off: 1, seed: 7 }); expect(advance(me, run, -1)).toEqual({ i: 4, off: -1, seed: 7 }); });
test('con menos de la mitad, sigue pendiente', () => { expect(advance(me, { ...run, sec: 800 }, 1)).toEqual(me); expect(resultOf(me, { ...run, sec: 800 })).toMatch(/sigue pendiente/); });
test('hacer otra sesión del plan o un entreno pegado no avanza', () => { expect(advance(me, { ...run, i: 8 }, 0)).toEqual(me); expect(advance(me, { ...run, custom: true }, 0)).toEqual(me); });
test('una ruta vale por la sesión dura o larga que tocaba, y no por la suave', () => {
  const route: Done = { ...run, work: { ...run.work, route: true, real: true } }; expect(advance(me, route, 1)).toEqual({ i: 4, off: 0, seed: 7 }); expect(advance({ ...me, i: 2 }, route, 0).i).toBe(2); expect(resultOf(me, route)).toMatch(/Intervalos/);
});
test('media hora trabajando vale por el paseo', () => { const desk: Done = { ...run, work: { ...run.work, desk: true } }; expect(advance({ ...me, i: 2 }, desk, 0).i).toBe(3); expect(advance(me, desk, 0).i).toBe(3); });
test('al acabar las cuatro semanas empieza otra vuelta, un punto más dura y con otro recorrido', () => { expect(advance({ i: 19, off: 0, seed: 7 }, { ...run, i: 19 }, 0)).toEqual({ i: 0, off: 1, seed: 8 }); expect(advance({ i: 19, off: 2, seed: 7 }, { ...run, i: 19 }, 1).off).toBe(2); });
