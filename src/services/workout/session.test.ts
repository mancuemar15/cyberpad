import { afterEach, describe, expect, test, vi } from 'vitest';
import { world } from '../testing.ts';
import type { World } from '../testing.ts';

const PAUSE = '08 02', WORK = { n: 'Corta', why: '', t: [[1, 3, 0], [1, 4, 5], [1, 3, 1]] as const };
const begin = async (w: World) => { w.session.begin(WORK); await w.pass(600); };
afterEach(() => { vi.useRealTimers(); });

test('empezar no arranca la banda ni manda nada', async () => { const w = await world({ auto: true }); await w.connect(0); await begin(w); await w.pass(8000); expect(w.orders()).toEqual(['00']); expect(w.run()).toMatchObject({ idle: true, sec: 0 }); });
test('en automático manda una vez por tramo y respeta lo que se cambie a mano', async () => {
  const w = await world({ auto: true }); await w.connect(2); await begin(w); await w.pass(8000); const first = w.orders(); expect(w.sim.kmh).toBe(3); expect(first.filter(x => x.startsWith('03'))).toEqual(['03 00 00']);
  w.sim.goal = 2.2; await w.pass(6000); expect(w.orders(), 'no corrige el mando').toEqual(first); w.session.skip(); await w.pass(9000); expect(w.orders().filter(x => x.startsWith('03'))).toEqual(['03 00 00', '03 32 00']); expect(w.sim.kmh).toBe(4);
});
test('sin cambios automáticos no manda nada', async () => { const w = await world({ auto: false }); await w.connect(3); await begin(w); w.session.skip(); await w.pass(9000); expect(w.orders()).toEqual(['00']); });
test('pausar detiene la banda y el cronómetro', async () => { const w = await world(); await w.connect(3); await begin(w); w.session.togglePause(); await w.pass(5000); expect(w.orders().at(-1)).toBe(PAUSE); const { sec } = w.run() ?? {}; await w.pass(5000); expect(w.run()?.sec).toBe(sec); });
test('apunta los cambios reales de ritmo, con su segundo', async () => { const w = await world(); await w.connect(3); await begin(w); await w.pass(20000); w.sim.goal = 4; await w.pass(20000); const p = w.run()?.p ?? []; expect(p[0]).toEqual([0, 3, 0]); expect(p.at(-1)?.[1]).toBe(4); });
test('sin cinta cuenta con lo previsto', async () => { const w = await world(); await begin(w); await w.pass(60000); expect(w.run()?.real).toBe(false); expect(w.run()?.km).toBeCloseTo(.05, 2); expect(Object.values(w.me().days)[0]?.s).toBeGreaterThan(55); });
describe('al terminar', () => {
  const finish = async (saved = {}) => { const w = await world(saved); await begin(w); await w.pass(181000); expect(w.run()?.over).toBe(true); return w; };
  test('guarda la sesión con el formato de siempre', async () => { const w = await finish(); w.session.save(0); expect(w.run()).toBeNull(); const log = w.stored().log as object[]; expect(log).toHaveLength(1); expect(Object.keys(log[0] ?? {}).sort()).toEqual(['a', 'by', 'd', 'desk', 'hard', 'k', 'km', 'm', 'n', 'ok', 'p', 'r', 's', 'steps', 'up']); });
  test('descartarla quita también del día lo que se apuntó', async () => { const w = await finish(); w.session.discard(); expect(w.me().log).toEqual([]); expect(Object.values(w.me().days)[0]?.s).toBeLessThan(.01); });
});
test('al recargar sigue por donde iba, sin mandar nada', async () => { const w = await world(); await begin(w); await w.pass(30000); const saved = w.stored(), z = await world(saved); expect(z.run()?.el).toBeGreaterThan(25); expect(z.orders()).toEqual([]); });
