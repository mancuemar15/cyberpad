import { expect, test } from 'vitest';
import { byZone, goal, km, legAt, parse, total, upTo } from './workout.ts';
import type { Leg } from './workout.ts';

const T: Leg[] = [[3, 3, 0], [4, 4, 10], [3, 3.5, 2]];

test('qué toca en cada minuto', () => { expect(legAt(T, 0)).toBe(T[0]); expect(legAt(T, 3)).toBe(T[1]); expect(legAt(T, 99)).toBe(T[2]); });
test('lo hecho hasta un minuto', () => { expect(upTo(T, 4)).toEqual([[3, 3, 0], [1, 4, 10]]); expect(upTo(T, 0)).toEqual([]); });
test('minutos de cada zona', () => { expect(byZone(T)).toEqual({ easy: 6, mid: 0, hard: 4 }); });
test('cuentas del total', () => { expect(total(T)).toBe(10); expect(km([[30, 4, 0]])).toBe(2); expect(goal(T[1]!)).toBe('4,0 km/h y 10 %'); });
test('un entreno pegado se recorta a los límites y se rechaza si no se entiende', () => {
  const o = parse('Aquí va: {"n":"Mío","t":[[5,99,99],[0.1,0.2,3.4]]} ¡ánimo!');
  expect([o.n, o.t]).toEqual(['Mío', [[5, 6, 14], [.5, 1, 3]]]);
  for (const x of ['hola', '{"n":"x"}', '{"t":[]}', '{"t":[[1,2]]}', '{"t":[[1,-2,3]]}', '{"t":[["a",2,3]]}', `{"t":${JSON.stringify(Array(81).fill([1, 3, 0]))}}`, '{"t":[[60,3,0],[60,3,0],[1,3,0]]}']) expect(() => parse(x), x).toThrow();
});
