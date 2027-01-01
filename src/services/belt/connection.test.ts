import { afterEach, describe, expect, test, vi } from 'vitest';
import { world } from '../testing.ts';

const ASK = '00';
afterEach(() => { vi.useRealTimers(); });

describe('si se corta', () => {
  const cut = async (kmh: number) => { const w = await world({ i: 0 }); await w.connect(kmh); const before = w.orders().length; w.sim.far = true; w.sim.cut(); await w.pass(300); return { ...w, before }; };
  test('avisa, guarda el último dato y no da por hecho que la banda ha parado', async () => { const w = await cut(3); expect(w.state()).toMatchObject({ linked: false, control: false, cut: true, wanted: true }); expect(w.state().live.kmh).toBe(3); });
  test('reconecta sola y solo vuelve a pedir el control', async () => { const w = await cut(3); w.sim.far = false; await w.pass(5000); expect(w.state()).toMatchObject({ linked: true, cut: false }); expect(w.orders().slice(w.before)).toEqual([ASK]); });
  test('tras 20 intentos lo deja, pero sigue avisando', async () => { const w = await cut(3); await w.pass(60000); expect(w.state()).toMatchObject({ wanted: false, cut: true }); expect(w.state().message).toMatch(/No se ha podido reconectar/); });
  test('reintentar ahora no espera al siguiente intento', async () => { const w = await cut(3); w.sim.far = false; w.connection.retry(); await w.pass(200); expect(w.state().linked).toBe(true); });
  test('seguir con el mando quita el aviso sin dejar de reconectar', async () => { const w = await cut(3); w.connection.carryOn(); expect(w.state().cut).toBe(false); w.sim.far = false; await w.pass(5000); expect(w.state().linked).toBe(true); });
});
test('desconectar en marcha avisa de que la cinta sigue', async () => { const w = await world(); await w.connect(3); w.connection.disconnect(); expect(w.state()).toMatchObject({ linked: false, wanted: false, cut: false }); expect(w.state().message).toMatch(/sigue en marcha/); expect(w.orders()).toEqual([ASK]); });
test('lo que cuenta la cinta se apunta al día', async () => { const w = await world(); await w.connect(3, { s: 100, m: 90, n: 150 }); await w.pass(10000); const day = Object.values(w.me().days)[0]; expect(day?.steps).toBeGreaterThan(20); expect(day?.s).toBeLessThan(200); });
test('si deja de mandar datos, lo dice', async () => { const w = await world(); await w.connect(3); w.sim.auto = false; await w.pass(8000); expect(w.state().message).toMatch(/ha dejado de enviar datos/); });
test('una sesión ya terminada no pide reconectar', async () => { const w = await world({ run: { work: { n: 'x', why: '', t: [[1, 3, 0]] }, el: 60, sec: 60, last: Date.now(), over: true, p: [], i: 0 } }); await w.pass(2000); expect(w.state().message).not.toMatch(/Sesión recuperada/); });
test('sin Bluetooth en el navegador, explica cuál usar', async () => { const w = await world(); Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: undefined }); await w.connection.connect(); expect(w.state().message).toMatch(/Chrome o Edge/); });
