// Arranca los servicios de verdad con la cinta simulada y un reloj que mueve la prueba. Solo para pruebas.
import { vi } from 'vitest';

interface Sim { kmh: number; goal: number; inc: number; goalInc: number; s: number; m: number; n: number; auto: boolean; deaf: number; silent?: boolean; refuse: number; starts: boolean; far?: boolean; orders: { t: number; hex: string }[]; cut: () => void }
declare global { interface Window { belt: Sim; emit: () => void } }
let n = 0;
export const KEY = 'cyberpad.plan';

export async function world(saved?: object) {
  vi.useFakeTimers({ now: new Date(2026, 5, 10, 18, 5) }); vi.resetModules(); localStorage.clear(); sessionStorage.clear();
  if (saved) localStorage.setItem(KEY, JSON.stringify({ i: 0, log: [], days: {}, ...saved }));
  await import(/* @vite-ignore */ `../../sim/cinta.js?${n++}`);
  const [{ start }, control, connection, { belt }, session, { runs }, { nav }, { storage }] = await Promise.all([import('./start.ts'), import('./belt/control.ts'), import('./belt/connection.ts'), import('./belt/state.ts'), import('./workout/session.ts'), import('./workout/state.ts'), import('./nav/state.ts'), import('./storage/state.ts')]);
  const pass = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); };
  void start(); await pass(1000);
  return {
    control, connection, session, belt, runs, nav, storage, pass, sim: window.belt,
    me: () => storage.getState().me, run: () => runs.getState().run, state: () => belt.getState(),
    orders: () => window.belt.orders.map(x => x.hex), stored: () => JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>,
    // Conecta con la banda a la velocidad que se pida y espera a que la web lo sepa.
    async connect(kmh = 0, sim: Partial<Sim> = {}) { Object.assign(window.belt, { kmh, goal: kmh, auto: true }, sim); void connection.connect(); await pass(1500); },
  };
}
export type World = Awaited<ReturnType<typeof world>>;
