import { describe, expect, test } from 'vitest';
import { describeLeg, describeSlope, hardest } from './describe.ts';
import { inclines, stages } from './gpx.ts';
import type { Route } from './gpx.ts';
import { silhouetteOf } from './ridge.ts';
import type { Leg } from './workout.ts';

const T: Leg[] = [[3, 3, 0], [3, 4, 1], [4, 4, 10], [3.4, 3.5, 2]];
describe('un tramo del entreno', () => {
  test('dice sus ajustes, cuál es, cuándo toca y el esfuerzo', () => { expect(describeLeg(T, 2)).toEqual({ title: '4,0 km/h y 10 %', text: 'Tramo 3 de 4. 4 min, del 6 al 10. Fuerte.' }); });
  test('si no son minutos justos, lo dice con segundos', () => { expect(describeLeg(T, 3)?.text).toBe('Tramo 4 de 4. 3:24 min, de 10:00 a 13:24. Suave.'); });
  test('los decimales que se acumulan no ensucian la hora', () => { expect(describeLeg([[.1, 3, 0], [.2, 3, 0], [.7, 3, 0], [2, 3, 0]], 3)?.text).toContain('2 min, del 1 al 3'); });
  test('si ese tramo no existe, no hay nada que decir', () => { expect(describeLeg(T, 9)).toBeNull(); });
});
describe('una rampa de la ruta', () => {
  const R = silhouetteOf([[1.5, 9], [.5, 0], [1, -6], [1, 18]]), say = (i: number, x = {}) => describeSlope(R, i, { inclines: [9, 0, 0, 14], pace: 1, extra: 0, skip: false, exact: true, ...x });
  test('dice a qué velocidad y cuesta la harás, y cuánto sube de verdad', () => { expect(say(0)).toEqual({ title: '3,2 km/h y 9 %', text: 'Del km 0,0 al 1,5. Sube un 9 %. Fuerte.' }); expect(say(1)?.text).toBe('Del km 1,5 al 2,0. Llano. Suave.'); });
  test('avisa de lo que la cinta no puede hacer', () => { expect(say(2)?.text).toMatch(/Baja un 6 %, pero la cinta no baja: va en llano/); expect(say(3)?.text).toMatch(/Sube un 18 %, y la cinta se queda en 14 %/); expect(say(3)?.title).toMatch(/y 14 %$/); });
  test('una bajada quitada lo dice', () => { expect(say(2, { skip: true })).toEqual({ title: 'Bajada quitada', text: 'Del km 2,0 al 3,0. Baja un 6 %.' }); });
  test('cambia con el ritmo elegido', () => { expect(say(0, { pace: 0 })?.title).toBe('2,4 km/h y 9 %'); });
  test('en las rutas de la web la pendiente es la media', () => { expect(say(0, { exact: false })?.text).toMatch(/Sube un 9 % de media/); });
});
test('la cuesta que se enseña de cada rampa es la misma que se manda a la cinta', () => {
  const r: Route = { n: 'x', km: 4, up: 1, k: [[1, 4.4], [1, 4.4], [1, 4.4], [1, 20]], alt: [], xy: [] }, sent = stages(r).flatMap(s => s.k), at = (km: number) => { let pos = 0; return sent.find(x => (pos += x[0]) >= km - 1e-9)?.[1]; };
  inclines(r).forEach((inc, i) => { expect(at(i + .5), `km ${i}`).toBe(inc); });
});

describe('lo más duro de un vistazo', () => {
  test('el tramo que más cuesta, no el más rápido', () => { expect(hardest([[3, 3, 0], [5, 5.5, 0], [4, 4, 12], [2, 2.5, 0]])).toBe('Lo más duro: 4,0 km/h y 12 %'); });
  test('si no hay cuestas, lo dice', () => { expect(hardest([[2, 1.8, 0], [27, 2.4, 0], [1, 1.5, 0]])).toBe('Todo en llano, hasta 2,4 km/h'); expect(hardest([])).toBe(''); });
});
