import { expect, test } from 'vitest';
import { EMPTY } from './days.ts';
import { sumWeek, weekOf } from './week.ts';

const NOW = new Date(2026, 11, 31, 19, 40), KEY = '2026-12-29';   // jueves; el martes se caminó
const session = { d: +new Date(2026, 11, 29, 19), n: 'Base', s: 1200, p: [[0, 3, 0], [600, 4, 10]] as [number, number, number][] };
const saved = { days: { [KEY]: { ...EMPTY, s: 1800, km: 2, steps: 3000 } }, far: {}, log: [session] };

test('la semana empieza en lunes y tiene siete días', () => { const w = weekOf(saved, NOW); expect(w).toHaveLength(7); expect(w[0]!.key).toBe('2026-12-28'); expect(w.findIndex(x => x.today)).toBe(3); });
test('reparte los minutos del día por esfuerzo, y el resto va sin sesión', () => { const d = weekOf(saved, NOW)[1]!; expect(d.zones).toEqual({ easy: 10, mid: 0, hard: 10 }); expect([d.minutes, d.rest]).toEqual([30, 10]); });
test('suma la semana y cuenta los días caminados', () => { expect(sumWeek(weekOf(saved, NOW))).toMatchObject({ minutes: 30, steps: 3000, km: 2, walked: 1 }); expect(sumWeek(weekOf(saved, NOW, 1)).minutes).toBe(0); });
test('una sesión antigua, sin detalle, va sin esfuerzo y no rompe nada', () => { const d = weekOf({ ...saved, log: [{ d: session.d, s: 600 }] }, NOW)[1]!; expect(d.rest).toBe(30); });
test('cuenta los días con el objetivo de pasos cumplido', () => { const day = (steps: number) => ({ s: 60, km: 1, steps, up: 0, k: 0 }), all = { days: { '2026-12-28': day(10000), '2026-12-29': day(9999), '2026-12-30': day(12500) }, far: {}, log: [] }; expect(sumWeek(weekOf(all, NOW)).reached).toBe(2); });
test('con chaleco, los minutos van a la zona que de verdad costó', () => { const p = [[0, 4, 8]] as [number, number, number][], of = (x: object) => weekOf({ ...saved, log: [{ ...session, p, ...x }], kg: 80 }, NOW)[1]!.zones; expect(of({})).toEqual({ easy: 0, mid: 20, hard: 0 }); expect(of({ v: 8 })).toEqual({ easy: 0, mid: 0, hard: 20 }); });
