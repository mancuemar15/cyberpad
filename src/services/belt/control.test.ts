// Las reglas de seguridad de docs/seguridad.md. Si falla una, no se publica.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { world } from '../testing.ts';
import type { World } from '../testing.ts';

const ASK = '00', START = '07', STOP = '08 01';
const value = (x: string) => { const [, a = 0, b = 0] = x.split(' ').map(y => parseInt(y, 16)); return a | b << 8; };
const speeds = (w: World) => w.orders().filter(x => x.startsWith('02')).map(x => value(x) / 100), slopes = (w: World) => w.orders().filter(x => x.startsWith('03')).map(x => value(x) / 10);
const connected = async (kmh = 0, sim = {}, saved?: object) => { const w = await world(saved); await w.connect(kmh, sim); return w; };
const press = (w: World, n = 1) => { for (let i = 0; i < n; i++) w.control.pressStart(); };
afterEach(() => { vi.useRealTimers(); });

test('conectar solo pide el control: no mueve nada', async () => { const w = await connected(); await w.pass(5000); expect(w.orders()).toEqual([ASK]); expect(w.state()).toMatchObject({ linked: true, control: true, owned: true }); });
describe('arrancar', () => {
  test('pide dos toques seguidos', async () => {
    const w = await connected(); press(w); expect(w.state().armed).toBe(true); await w.pass(5000); expect(w.state().armed).toBe(false); expect(w.orders()).toEqual([ASK]);
    press(w); await w.pass(300); expect(w.orders()).toEqual([ASK]); press(w); await w.pass(200); expect(w.state().doing).toBe('starting'); await w.pass(3000); expect(w.orders()).toEqual([ASK, START]); expect(w.sim.kmh).toBe(1); expect(w.state().doing).toBeNull();
  });
  test('con la banda en marcha no hace nada', async () => { const w = await connected(3); press(w, 2); await w.pass(3000); expect(w.orders()).toEqual([ASK]); });
  test('si no arranca, lo intenta dos veces y lo dice', async () => { const w = await connected(0, { starts: false }); press(w, 2); await w.pass(13000); expect(w.orders()).toEqual([ASK, START, START]); expect(w.state().note).toMatchObject({ text: 'No ha arrancado. Prueba con el mando.' }); });
});
describe('velocidad y cuesta', () => {
  test('con la banda quieta no manda nada', async () => { const w = await connected(); w.control.nudge({ kmh: 1 }); w.control.nudge({ inc: 1 }); w.control.want(4, 5); await w.pass(3000); expect(w.orders()).toEqual([ASK]); });
  test('la velocidad cambia en pasos de 0,5 como máximo y la cuesta de una vez', async () => {
    const w = await connected(3); for (let i = 0; i < 5; i++) w.control.nudge({ kmh: 1 }); for (let i = 0; i < 3; i++) w.control.nudge({ inc: 1 }); expect(w.state().target).toEqual({ kmh: 5.5, inc: 3 });
    await w.pass(9000); const k = [3, ...speeds(w)]; k.slice(1).forEach((x, i) => { expect(x - (k[i] ?? 0)).toBeLessThanOrEqual(.5 + 1e-9); }); expect(k.at(-1)).toBe(5.5); expect(slopes(w).at(-1)).toBe(3);
  });
  test('dos toques seguidos en la cuesta suben dos puntos, aunque la cinta aún no lo refleje', async () => { const w = await connected(3); w.sim.auto = false; w.control.nudge({ inc: 1 }); await w.pass(150); expect(w.state().target.inc).toBe(1); w.control.nudge({ inc: 1 }); await w.pass(150); expect(slopes(w)).toEqual([1, 2]); });
  test('si la cinta rechaza una cuesta, la siguiente parte de la de verdad', async () => { const w = await connected(3); w.sim.refuse = 4; w.control.nudge({ inc: 1 }); await w.pass(150); w.sim.refuse = 1; w.control.nudge({ inc: 1 }); await w.pass(150); expect(slopes(w)).toEqual([1, 1]); });
  test('nunca pasa de 6 km/h ni del 14 %', async () => { const w = await connected(5); for (let i = 0; i < 30; i++) { w.control.nudge({ kmh: 1 }); w.control.nudge({ inc: 1 }); } w.control.want(99, 99); await w.pass(9000); expect(Math.max(...speeds(w))).toBe(6); expect(Math.max(...slopes(w))).toBe(14); });
  test('con datos viejos no manda nada', async () => { const w = await connected(3); w.sim.auto = false; await w.pass(4000); w.control.nudge({ kmh: 1 }); w.control.nudge({ inc: 1 }); await w.pass(1000); expect(w.orders()).toEqual([ASK]); });
  test('si pierde el permiso, lo pide otra vez y repite la orden', async () => { const w = await connected(3); w.sim.refuse = 5; w.control.nudge({ inc: 1 }); await w.pass(1500); expect(w.orders()).toEqual([ASK, '03 0a 00', ASK, '03 0a 00']); });
});
describe('parar', () => {
  test('adelanta a lo que estuviera en espera, y después no sale nada más', async () => { const w = await connected(1.5); for (let i = 0; i < 8; i++) w.control.nudge({ kmh: 1 }); await w.pass(900); void w.control.halt(); await w.pass(6000); const o = w.orders(), at = o.indexOf(STOP); expect(at).toBeGreaterThan(1); expect(o.slice(at)).toEqual([STOP]); expect(w.sim.kmh).toBe(0); expect(w.state().note.text).toBe(''); });
  test('sale al momento aunque la cinta no haya contestado a lo anterior', async () => { const w = await connected(3); w.sim.silent = true; w.control.nudge({ kmh: 1 }); await w.pass(300); const t = Date.now(); void w.control.halt(); await w.pass(500); expect((w.sim.orders.find(x => x.hex === STOP)?.t ?? Infinity) - t).toBeLessThan(500); });
  test('durante la cuenta atrás: si la banda arranca después, la para otra vez', async () => { const w = await connected(); press(w, 2); await w.pass(200); void w.control.halt(); await w.pass(15000); const o = w.orders(); expect(o.slice(0, 2)).toEqual([ASK, START]); expect(o.length).toBeGreaterThanOrEqual(4); expect(o.slice(2).every(x => x === STOP)).toBe(true); expect(w.sim.kmh).toBe(0); });
  test('si la banda no para, insiste tres veces y avisa, aunque conteste que sí', async () => { const w = await connected(3, { deaf: 1 }); void w.control.halt(); await w.pass(200); expect(w.state().doing).toBe('stopping'); await w.pass(20000); expect(w.orders()).toEqual([ASK, STOP, STOP, STOP]); expect(w.state().note).toEqual({ text: 'LA CINTA NO SE HA PARADO. Usa el mando.', alarm: true }); });
  test('si la banda para, no avisa, aunque conteste que no', async () => { const w = await connected(3); w.sim.refuse = 4; setTimeout(() => { w.sim.goal = 0; }, 300); void w.control.halt(); await w.pass(8000); expect(w.state().note.text).toBe(''); });
  test('con la banda ya parada también se puede pulsar', async () => { const w = await connected(); void w.control.halt(); await w.pass(4000); expect(w.orders()).toEqual([ASK, STOP]); expect(w.state().doing).toBeNull(); });
  test('sin conexión no promete nada: dice que se use el mando', async () => { const w = await world(); expect(await w.control.halt()).toBe(false); expect(w.orders()).toEqual([]); expect(w.state().note.text).toMatch(/mando/); });
});
