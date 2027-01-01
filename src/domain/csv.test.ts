import { expect, test } from 'vitest';
import { table } from './csv.ts';

test('columnas, decimales y nombres con trampa', () => {
  const at = (h: number) => +new Date(2026, 5, 1, h), t = table([{ d: at(12), a: at(11), n: 'Base', s: 1800, km: 2.345, up: 40, steps: 0, k: 100, r: 0, desk: false, ok: true, m: true, p: [[0, 3, 0], [65, 4.5, 8]], v: 8 }, { d: at(13), n: '=1+1;"x"', s: 60 }]), r = t.split('\r\n');
  expect(t.charCodeAt(0)).toBe(0xfeff); expect(r).toHaveLength(3); expect(new Set(r.slice(0, 2).map(x => x.split(';').length)).size).toBe(1);
  expect(r[1]).toBe('2026-06-01 11:00;2026-06-01 12:00;Base;Entreno;30;2,35;4,7;40;;100;En su punto;Sí;Sí;0:00 3,0 km/h y 0 % | 1:05 4,5 km/h y 8 %;8'); expect(r[2]).toContain(`"'=1+1;""x"""`);
});
