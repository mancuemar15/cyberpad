// Cómo llevar la web compilada a cada pantalla y estado, con la cinta simulada. Lo usan las capturas y la prueba de maquetación.
import { build } from '../src/domain/plan.ts';
import { sample } from './datos.js';

export const NOW = Date.parse('2026-12-31T19:40:00Z'), KEY = 'cyberpad.plan';
export const SIZES = { iphone: { width: 390, height: 844 }, bluefy: { width: 390, height: 664 }, pequeno: { width: 375, height: 560 }, escritorio: { width: 1280, height: 800 } };   // bluefy: alto aproximado, sus barras quitan sitio
const press = (p, name) => p.evaluate(n => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('aria-label') ?? x.textContent).startsWith(n)); if (!b) throw new Error(`No hay botón ${n}`); b.click(); }, name);
const belt = (p, o) => p.evaluate(o => { Object.assign(window.belt, o); window.emit(); }, o), tab = id => p => p.evaluate(x => document.querySelector(`[data-testid=ir-${x}]`).click(), id);
const connect = async (p, kmh, inc, n = 1210) => { await belt(p, { kmh, goal: kmh, inc, goalInc: inc, s: 700, m: 760, n }); if (await p.$('[data-testid=conectar]')) await p.evaluate(() => document.querySelector('[data-testid=conectar]').click()); else await link(p); await p.clock.runFor(1500); await belt(p, {}); await p.clock.runFor(1000); };
// En el móvil, durante el entreno, Conectar está dentro de Ajustar.
const link = async p => { await press(p, 'Ajustar'); await p.clock.runFor(100); await press(p, 'Conectar'); await p.clock.runFor(900); await press(p, 'Listo'); };
// Una sesión a medias se recupera como tras una recarga, así que los números son creíbles desde el primer momento.
const PLAN = build(6, 0, 7), running = (el, x = {}) => o => ({ ...o, run: { work: PLAN, start: NOW - el * 1000, p: [[0, 3, 0], [180, 4, 1], [360, 4, 10]], real: true, el, sec: el, km: el * .00115, up: el * .075, kcal: el * .118, steps: Math.round(el * 1.78), counts: true, loose: null, last: NOW, seg: -1, warned: -1, custom: false, i: 6, paused: false, ...x } });
const cut = async p => { await p.evaluate(() => { window.belt.far = true; window.belt.cut(); }); await p.clock.runFor(1200); };
const steps = n => running(461, { steps: n });
const LONG = running(461, { sec: 7265, steps: 99999, km: 12.84, up: 1120, kcal: 1298, work: { n: 'Collado de las Águilas: etapa 12 de 14', why: '', t: [[3, 3, 0], [59.9, 4, 10], [60, 4.5, 12]] } }), same = o => o, none = async () => {};

// El lunes, Base, y ayer, día duro: hoy toca fuerza en casa.
const strength = marks => o => ({ ...o, marks, log: [{ d: NOW - 2592e5, s: 2400, n: 'Base', ok: true, hard: false, r: 0 }, { d: NOW - 864e5, s: 2400, n: 'Cuestas de fuerza', ok: true, hard: true, r: 0 }] });
// nombre: [qué hay guardado, qué hacer]
export const WALKING = {
  'entreno-suave': [running(700), p => connect(p, 3.5, 2)], 'entreno-medio': [running(200), p => connect(p, 4.8, 5)], 'entreno-fuerte': [running(461), p => connect(p, 4, 10)], 'entreno-maximo': [running(461), p => connect(p, 3, 14)],
  'entreno-0-pasos': [steps(0), p => connect(p, 4, 10, 0)], 'entreno-999-pasos': [steps(999), p => connect(p, 4, 10)], 'entreno-9999-pasos': [steps(9999), p => connect(p, 4, 10)], 'entreno-99999-pasos': [LONG, p => connect(p, 4, 10)],
  'entreno-sin-cinta': [running(461), none],
  'entreno-aviso': [running(766), p => connect(p, 3.5, 2)],
  'entreno-ajustar': [running(461), async p => { await connect(p, 4, 10); if (await p.evaluate(() => innerWidth < 900)) { await press(p, 'Ajustar'); await p.clock.runFor(200); } }],
  'entreno-nivel': [running(461), async p => { await connect(p, 4, 12); if (await p.evaluate(() => innerWidth < 900)) { await press(p, 'Ajustar'); await p.clock.runFor(200); if (!await p.$('[data-testid=nivel]')) { await press(p, 'Nivel'); await p.clock.runFor(200); } } await press(p, 'Subir nivel'); await p.clock.runFor(200); }],
  'entreno-viaje': [o => ({ ...running(461)(o), trip: 'mulhacen@2026-12-28' }), p => connect(p, 4, 10)],
  'entreno-sorpresa': [running(820, { asked: true, offer: { kind: 'wall', at: 818, until: 836, leg: [2, 3.9, 14], ask: '¿Un muro?', text: '2 min al 14\u00a0%, a 3,9\u00a0km/h', said: '' } }), p => connect(p, 3.5, 2)],
  'entreno-pausa': [running(640, { paused: true }), async p => { await press(p, 'Seguir'); await p.clock.runFor(100); await connect(p, 0, 2); await press(p, 'Pausa'); await p.clock.runFor(300); }],
  'entreno-parada': [running(640), async p => { await connect(p, 0, 2); await p.clock.runFor(4000); }],
  'entreno-sin-conexion': [running(461), async p => { await connect(p, 4, 10); await cut(p); }],
};
export const PAGES = {
  'hoy': [same, none], 'hoy-vacio': [() => null, none], 'hoy-conectada': [same, p => connect(p, 0, 0)], 'hoy-en-marcha': [same, p => connect(p, 3.2, 5)], 'hoy-sin-conexion': [same, async p => { await connect(p, 3.2, 5); await cut(p); }],
  'hoy-chaleco': [same, async p => { await press(p, 'Más tiempo'); await p.clock.runFor(100); await press(p, '60'); await press(p, '8'); }], 'hoy-chaleco-si': [o => ({ ...o, steep: 6 }), async p => { await press(p, '¿Chaleco'); }], 'hoy-mas-tiempo': [o => ({ ...o, steep: 6, log: o.log.filter(x => x.d < NOW - 5 * 864e5) }), async p => { await press(p, '¿15 min más'); }], 'hoy-fuerza': [strength('2026-12-23F6,2026-12-25F6'), none], 'hoy-fuerza-hecha': [strength('2026-12-31F10'), none],
  'hoy-viaje': [o => ({ ...o, trip: 'teide@2026-12-01' }), none], 'hoy-vuelta': [o => ({ ...o, trip: 'leon@2026-12-01', log: o.log.filter(x => x.d < NOW - 5 * 864e5) }), none],
  'terminado-viaje': [o => ({ ...running(2400, { over: true, up: 180 })(o), trip: 'mulhacen@2026-12-28' }), none],
  'terminado': [running(2400, { over: true }), none], 'terminado-chaleco': [running(2400, { over: true, vest: 8 }), none], 'rutas': [same, tab('route')], 'ruta': [same, async p => { await tab('route')(p); await p.clock.runFor(100); await press(p, 'Collado'); }], 'ruta-seguidas': [same, async p => { await tab('route')(p); await p.clock.runFor(100); await press(p, 'O Cebreiro'); await p.clock.runFor(100); await press(p, 'Subir etapas'); }], 'ruta-web': [same, async p => { await tab('route')(p); await p.clock.runFor(100); await press(p, 'O Cebreiro'); }], 'reto': [same, async p => { await tab('route')(p); await p.clock.runFor(100); await press(p, 'Pirámide'); }],
  'trabajar': [same, tab('desk')], 'trabajar-2-horas': [o => ({ ...o, min: 120, h: 3 }), tab('desk')], 'datos': [same, tab('data')], 'datos-vacio': [() => null, tab('data')],
  'datos-pasos': [same, async p => { await tab('data')(p); await p.clock.runFor(100); await p.evaluate(() => [...document.querySelectorAll('[role=radio]')].find(x => x.textContent === 'Pasos').click()); }],
  'sesion': [same, async p => { await tab('data')(p); await p.clock.runFor(100); await p.evaluate(() => document.querySelector('[data-testid=sesiones] button').click()); }],
  'ajustes': [same, tab('more')],
};
export const STATES = { ...WALKING, ...PAGES };

// Abre la web en ese estado, con el reloj parado en NOW.
export async function visit(browser, url, name, { size = 'iphone', ...opt } = {}) {
  const [state, act] = STATES[name], c = await browser.newContext({ viewport: SIZES[size], timezoneId: 'UTC', locale: 'es-ES', ...opt }), p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.clock.install({ time: NOW }); const o = state(sample(NOW));
  if (o) await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify(o, (k, v) => k === 'last' ? NOW : v)]);
  await p.goto(url); await p.clock.runFor(1200); await act(p); await p.clock.runFor(300); await p.evaluate(() => document.fonts.ready.then(() => null));
  return p;
}
