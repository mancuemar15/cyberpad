import { expect, test } from 'vitest';
import { clock, dayKey, dec, hours, isDay, num, remaining } from './format.ts';

test('números en español', () => { expect(dec(4, 1)).toBe('4,0'); expect(num(1234.4)).toBe('1.234'); expect(num(99999)).toBe('99.999'); });
test('cronómetro', () => { expect(clock(5)).toBe('0:05'); expect(clock(136)).toBe('2:16'); expect(clock(3661)).toBe('1:01:01'); });
test('duraciones', () => { expect(hours(24)).toBe('24 min'); expect(hours(160)).toBe('2 h 40 min'); expect(hours(120)).toBe('2 h'); expect(hours(59.7)).toBe('1 h'); });
test('lo que queda de sesión, redondeado hacia arriba', () => { expect(remaining(61)).toBe('Quedan 2 min'); expect(remaining(60)).toBe('Queda 1 min'); expect(remaining(6480)).toBe('Quedan 1 h 48 min'); });
test('el día es el del aparato, no el de Londres', () => { expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'); });
test('solo valen días que existen', () => { expect(isDay('2026-02-28')).toBe(true); for (const x of ['2026-02-30', '2026-1-1', 'a', '']) expect(isDay(x)).toBe(false); });
