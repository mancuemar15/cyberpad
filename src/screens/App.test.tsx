// La app entera con los servicios de verdad, la cinta simulada y un reloj que mueve la prueba. Solo se sustituye la cinta.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Surprise } from '../domain/surprise.ts';
import { surpriseOf } from '../domain/surprise.ts';
import { world } from '../services/testing.ts';
import type { World } from '../services/testing.ts';

const WORK = { n: 'Corta', why: '', t: [[1, 3, 0], [1, 4, 10], [1, 3, 1]] as const };
type Screen = World & { tap: (name: RegExp | string) => Promise<void>; walk: () => Promise<void> };
async function open(saved?: object): Promise<Screen> {
  const w = await world(saved), { App } = await import('./App.tsx'); render(<App />);
  const pass = (ms: number) => act(() => w.pass(ms));
  return { ...w, pass, connect: (...x) => act(() => w.connect(...x)), tap: async name => { act(() => { fireEvent.click(screen.getByRole('button', { name })); }); await pass(100); }, walk: () => act(async () => { w.session.begin(WORK); await w.pass(600); }) };
}
const button = (name: RegExp | string) => screen.queryByRole('button', { name }), text = (id: string) => screen.queryByTestId(id)?.textContent ?? '';
afterEach(() => { vi.useRealTimers(); });

describe('Parar', () => {
  test('sin cinta no estorba, y con cinta está en todas las pestañas, también con la banda quieta', async () => {
    const w = await open(); expect(button(/^Parar/)).toBeNull(); await w.connect(0);
    for (const tab of ['Hoy', 'Rutas', 'Trabajar', 'Datos', 'Ajustes']) { await w.tap(tab); expect(button('Parar'), tab).toBeTruthy(); }
  });
  test('en el entreno está en todos los momentos: andando, en pausa, parada, avisando y sin conexión', async () => {
    const w = await open(); await w.walk(); expect(button(/^Parar/)).toBeTruthy(); await w.connect(3); expect(button('Parar')).toBeTruthy(); await w.pass(48500); expect(text('suelo')).toMatch(/Cambia|cambia/); expect(button('Parar')).toBeTruthy();
    await w.tap('Pausa'); await w.pass(5000); expect(button('Parar')).toBeTruthy(); await w.tap('Seguir'); await w.pass(4000); expect(text('suelo')).toMatch(/Banda parada/); expect(button('Parar')).toBeTruthy();
    w.sim.far = true; act(() => { w.sim.cut(); }); await w.pass(600); expect(button(/Parar.*No llega/)).toBeTruthy();
  });
  test('para la banda', async () => { const w = await open(); await w.connect(3); await w.walk(); await w.tap('Parar'); await w.pass(4000); expect(w.orders().at(-1)).toBe('08 01'); expect(w.sim.kmh).toBe(0); });
});
describe('caminando', () => {
  test('enseña velocidad, cuesta, tiempo y pasos, y lo que viene después', async () => { const w = await open(); await w.connect(3, { n: 1200, s: 700, m: 600 }); await w.walk(); await w.pass(10000); expect(text('velocidad')).toBe('3,0km/h'); expect(text('cuesta')).toBe('0 %cuesta'); expect(text('tiempo')).toMatch(/^0:[45]\d/); expect(text('pasos')).toMatch(/^\d+pasos$/); expect(text('suelo')).toMatch(/Suave.*Después, 4,0 km\/h y 10 %/); });
  test('sin cinta enseña lo que toca y no inventa los pasos', async () => { const w = await open(); await w.walk(); expect(text('velocidad')).toMatch(/^3,0/); expect(text('pasos')).toBe('–pasos'); });
  test('avisa 10 segundos antes y dice a qué cambia', async () => { const w = await open({ auto: true }); await w.connect(3); await w.walk(); await w.pass(49500); expect(text('suelo')).toMatch(/Cambia en \d+ segundos?4,0 km\/h10 %/); expect(w.orders().some(x => x === '03 64 00')).toBe(false); await w.pass(12000); expect(w.orders()).toContain('03 64 00'); });
  test('si cambias tú, el aviso te lo pide', async () => { const w = await open({ auto: false }); await w.connect(3); await w.walk(); await w.pass(49500); expect(text('suelo')).toMatch(/En \d+ segundos?, cambia a/); });
});
test('caminando no dice cómo te encuentras, que no lo sabe; al elegir ritmo en una ruta sí explica qué es cada uno', async () => {
  const w = await open({ i: 1 }); await w.connect(4, { inc: 10, goalInc: 10 }); await w.walk(); await w.pass(1000); expect(screen.getByRole('heading', { name: 'Fuerte' })).toBeTruthy(); expect(document.body.textContent).not.toMatch(/frases|charlar/);
  const z = await open(); await z.tap('Rutas'); await z.tap(/^O Cebreiro/); expect(text('ritmo')).toMatch(/frases completas/);
});
describe('Ajustar', () => {
  test('los mandos de velocidad y cuesta no están a la vista hasta que se piden', async () => { const w = await open(); await w.connect(3); await w.walk(); expect(button('Subir velocidad')).toBeNull(); await w.tap('Ajustar'); await w.tap('A mano'); await w.tap('Subir velocidad'); await w.pass(2000); expect(w.orders()).toContain('02 5e 01'); await w.tap('Listo'); expect(button('Subir velocidad')).toBeNull(); });
  test('se cierran solos si no los usas, y al avisar de un cambio', async () => { const w = await open(); await w.connect(3); await w.walk(); await w.tap('Ajustar'); await w.pass(21000); expect(button('Subir nivel')).toBeNull(); await w.tap('Ajustar'); await w.pass(19000); expect(button('Subir nivel')).toBeTruthy(); await w.pass(14000); expect(button('Subir nivel')).toBeNull(); });
  test('desde ahí se quitan los cambios automáticos y se pasa de tramo', async () => { const w = await open({ auto: true }); await w.connect(3); await w.walk(); await w.tap('Ajustar'); await w.tap(/Cambios automáticos: sí/); expect(w.me().auto).toBe(false); await w.tap('A mano'); await w.tap('Siguiente'); expect(w.run()?.el).toBeGreaterThanOrEqual(60); });
});
test('el tiempo que llevas se ve al caminar y en pausa, y en pausa no corre', async () => {
  const w = await open({ auto: true }); await w.connect(3); await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, sec: 1099 } })); }); await w.pass(1000); expect(text('llevas')).toMatch(/^Llevas 18:(19|20)$/);
  await w.tap('Pausa'); await w.pass(1000); const still = /Llevas (18:2\d)\./.exec(text('suelo'))?.[1]; expect(still).toBeTruthy(); await w.pass(5000); expect(text('suelo')).toContain(`Llevas ${still}.`);
});
describe('subir o bajar de nivel a mitad de sesión', () => {
  const slopes = (w: Screen) => w.orders().filter(x => x.startsWith('03')), legs = (w: Screen) => w.run()!.work.t.map(x => x[2]), level = () => screen.getByRole('group', { name: 'nivel' }).textContent;
  test('un toque cambia la cuesta de los tramos de esfuerzo que quedan; en uno suave no manda nada a la cinta', async () => {
    const w = await open({ auto: true }); await w.connect(3); await w.walk(); await w.tap('Ajustar'); expect(level()).toBe('Fuerteprevisto'); const before = slopes(w).length; await w.tap('Subir nivel'); expect(level()).toBe('Muy fuerteprevisto, fuerte'); expect(legs(w)).toEqual([0, 12, 1]); expect(text('nivel')).toMatch(/^Lo que queda, hasta el 12/); expect(slopes(w)).toHaveLength(before);
    await w.pass(65000); expect(slopes(w)).toContain('03 78 00');
  });
  test('no pasa del nivel más alto ni del más bajo', async () => {
    const w = await open(); await w.connect(3); await w.walk(); await w.tap('Ajustar'); await w.tap('Subir nivel'); await w.tap('Subir nivel'); expect(level()).toBe('A topeprevisto, fuerte'); expect(button('Subir nivel')).toHaveProperty('disabled', true); for (let i = 0; i < 4; i++) await w.tap('Bajar nivel'); expect(level()).toBe('Suaveprevisto, fuerte'); expect(button('Bajar nivel')).toHaveProperty('disabled', true);
  });
  test('en pleno tramo fuerte la cinta cambia al momento, también sin cambios automáticos, y volver lo deja como estaba', async () => {
    const w = await open(); await w.connect(4); await w.walk(); act(() => { w.session.skip(); }); await w.pass(3000); await w.tap('Ajustar'); if (!button('Bajar nivel')) await w.tap('Nivel'); await w.tap('Bajar nivel'); await w.pass(1500); expect(legs(w)).toEqual([0, 6, 1]); expect(slopes(w).at(-1)).toBe('03 3c 00');
    await w.tap('Bajar nivel'); expect(level()).toBe('Suaveprevisto, fuerte'); await w.tap('Subir nivel'); await w.tap('Subir nivel'); await w.pass(1500); expect(legs(w)).toEqual([0, 10, 1]); expect(slopes(w).at(-1)).toBe('03 64 00');
  });
  test('si la cinta no va a lo que toca, Ajustar abre los mandos, y desde ahí se llega al nivel', async () => { const w = await open(); await w.connect(5); await w.walk(); await w.tap('Ajustar'); expect(button('Subir velocidad')).toBeTruthy(); await w.tap('Nivel'); expect(button('Subir nivel')).toBeTruthy(); expect(button('Subir velocidad')).toBeNull(); });
  test('trabajando no se ofrece', async () => { const w = await open(); await w.connect(3); await w.tap('Trabajar'); await w.tap('Empezar'); await w.pass(600); await w.tap('Ajustar'); expect(button('Subir velocidad')).toBeTruthy(); expect(button('Nivel')).toBeNull(); expect(button('Subir nivel')).toBeNull(); });
  test('el plan aprende: subir y que vaya bien se queda para la próxima', async () => {
    const w = await open({ i: 1, log: [made(8, 'Base')] }); await w.tap('Empezar'); await w.pass(600); act(() => { w.session.setLevel(4); w.runs.setState(s => ({ run: s.run && { ...s.run, el: 2400, sec: 2400, over: true } })); }); await w.pass(600); expect(text('valorar')).toMatch(/Has subido de nivel/); await w.tap('En su punto'); expect(w.me().steep).toBe(2);
  });
});
describe('si se pierde la conexión caminando', () => {
  const cut = async () => { const w = await open(); await w.connect(3); await w.walk(); await w.pass(5000); w.sim.far = true; act(() => { w.sim.cut(); }); await w.pass(4000); return w; };
  test('lo dice, no asume que ha parado y pide usar el mando', async () => { await cut(); const alert = screen.getByRole('alert'); expect(alert.textContent).toMatch(/Conexión perdida.*puede seguir en marcha.*mando/); expect(alert.textContent).toMatch(/Reconectando. Intento \d+ de 20/); expect(text('velocidad')).toMatch(/^3,0/); expect(screen.getByText(/Dato de hace \d+ s/)).toBeTruthy(); });
  test('se puede seguir con el mando y volver a pausar o terminar', async () => { const w = await cut(); await w.tap('Usar el mando'); expect(screen.queryByRole('alert')).toBeNull(); expect(button('Pausa')).toBeTruthy(); });
  test('fuera del entreno también avisa', async () => { const w = await open(); await w.connect(3); w.sim.far = true; act(() => { w.sim.cut(); }); await w.pass(300); expect(screen.getByRole('alert').textContent).toMatch(/puede seguir en marcha/); expect(button(/Parar.*Usa el mando/)).toBeTruthy(); expect(text('estado')).toBe('Conexión perdida'); });
});
describe('arrancar', () => {
  test('pide dos toques, también en el entreno', async () => { const w = await open(); await w.connect(0); await w.walk(); await w.tap('Arrancar'); await w.pass(300); expect(w.orders()).toEqual(['00']); await w.tap('Toca otra vez'); await w.pass(3000); expect(w.orders()).toEqual(['00', '07']); });
});
describe('al terminar', () => {
  test('se valora y queda en Datos', async () => { const w = await open({ kg: 70 }); await w.walk(); await w.tap('Pausa'); await w.tap('Terminar'); expect(screen.getByText(/¿Cómo ha ido\?/)).toBeTruthy(); await w.tap('En su punto'); expect(w.me().log).toHaveLength(1); await w.tap('Datos'); const rows = within(screen.getByTestId('sesiones')).getAllByRole('button'); expect(rows[0]?.textContent).toMatch(/Corta/); fireEvent.click(rows[0]!); expect(screen.getByRole('heading', { name: 'Corta' })).toBeTruthy(); });
});
describe('ver los ajustes de un tramo', () => {
  const choose = (name: RegExp, n: number) => { act(() => { fireEvent.change(screen.getAllByRole('slider', { name })[0]!, { target: { value: String(n) } }); }); };
  test('en Hoy, sin cambiar el entreno ni mandar nada a la cinta', async () => { const w = await open({ i: 1 }); await w.connect(3); const before = { saved: w.stored().i, orders: w.orders().length }; expect(text('ajustes-tramo')).toMatch(/^(Lo más duro|Todo en llano)/); choose(/Tramos/, 3); expect(text('ajustes-tramo')).toBe('4,0 km/h y 11 %Tramo 3 de 12. 4 min, del 6 al 10. Fuerte.'); await w.pass(2000); expect({ saved: w.stored().i, orders: w.orders().length }).toEqual(before); });
  test('al cambiar de entreno se suelta', async () => { const w = await open(); await w.tap('Trabajar'); choose(/Tramos/, 2); expect(text('ajustes-tramo')).toMatch(/^2,4 km\/h/); act(() => { fireEvent.click(screen.getByRole('radio', { name: 'Revisar' })); }); expect(text('ajustes-tramo')).toMatch(/^(Lo más duro|Todo en llano)/); });
  test('en una sesión hecha, el ritmo que se llevó', async () => { const w = await open({ log: [{ d: Date.now(), a: 1, n: 'Base', s: 600, km: .6, p: [[0, 3, 0], [90, 4.2, 6]] }] }); await w.tap('Datos'); act(() => { fireEvent.click(within(screen.getByTestId('sesiones')).getAllByRole('button')[0]!); }); choose(/Tramos/, 2); expect(text('ajustes-tramo')).toBe('4,2 km/h y 6 %Tramo 2 de 2. 8:30 min, de 1:30 a 10:00. Medio.'); });
  test('en una ruta, la rampa y a qué velocidad', async () => { const w = await open(); await w.tap('Rutas'); await w.tap(/^O Cebreiro/); choose(/Rampas/, 1); expect(text('ajustes-tramo')).toBe('4,8 km/h y 2 %Del km 0,0 al 0,6. Sube un 2 % de media. Suave.'); });
});
// Junio de 2026: el 8 es lunes. Una sesión hecha ese día por la tarde.
const made = (day: number, n: string, hard = false) => ({ d: +new Date(2026, 5, day, 19), s: 2400, n, ok: true, hard }), on = async (w: Screen, day: number, hour = 9) => { vi.setSystemTime(new Date(2026, 5, day, hour)); await w.pass(1000); }, title = () => text('entreno');
describe('lo que conviene hoy', () => {
  const log = [made(8, 'Base'), made(9, 'Cuestas de fuerza', true)];
  test('cambia con el día y con lo hecho, y dice por qué', async () => {
    const w = await open({ log: log.slice(0, 1) }); await on(w, 9); expect([title(), text('cual')]).toEqual(['Cuestas de fuerza', 'Martes, día duro. Llevas 0 de 2 esta semana.']); await on(w, 13); expect(title()).toBe('Ruta larga');
  });
  test('la fuerza se apunta y se puede quitar; no hay nada que arrancar ni se manda nada a la cinta', async () => {
    const w = await open({ log }); await w.connect(3); const before = w.orders().length; expect(title()).toBe('Fuerza en casa'); expect(button('Empezar')).toBeNull(); await w.tap('Ya la he hecho'); expect(w.me().marks).toBe('2026-06-10F'); expect([title(), text('cual')]).toEqual(['Hecho por hoy', 'Mañana, Intervalos 3+3.']);
    await w.tap('Quitar'); expect(w.me().marks).toBe(''); expect(title()).toBe('Fuerza en casa'); expect(w.orders()).toHaveLength(before);
  });
  test('en la fuerza se elige el chaleco, y queda apuntado', async () => {
    const w = await open({ log, marks: '2026-06-03F6,2026-06-05F6' }); expect(text('chaleco')).toBe('Llevas dos días con 6 kg: hoy, 7.'); expect(screen.getByRole('radio', { name: '7' }).getAttribute('aria-checked')).toBe('true'); act(() => { screen.getByRole('radio', { name: '8' }).click(); }); await w.tap('Ya la he hecho'); expect(w.me().marks).toBe('2026-06-03F6,2026-06-05F6,2026-06-10F8'); expect(screen.getByText('Fuerza apuntada, con 8 kg de chaleco.')).toBeTruthy();
  });
  test('la ruta larga hecha fuera pide dos toques, cuenta para la semana y no inventa kilómetros', async () => {
    const w = await open({ log }); await on(w, 13); await w.tap(/larga fuera/); expect(w.me().marks).toBe(''); await w.tap(/Toca otra vez/); expect(w.me()).toMatchObject({ marks: '2026-06-13L' }); expect(w.me().log).toHaveLength(2); expect(title()).toBe('Hecho por hoy'); expect(button(/larga fuera/)).toBeNull();
  });
  test('entre semana no pregunta por la ruta larga', async () => { const w = await open({ log: [] }); await on(w, 9); expect(button(/larga fuera/)).toBeNull(); });
  test('para trabajar aconseja minutos y cuesta; al tocarlo los deja puestos, sin arrancar nada', async () => {
    const w = await open({ log: log.slice(0, 1), min: 30, h: 3 }); await on(w, 9); await w.tap(/^Trabajando, 90 min en llano/); expect(w.me()).toMatchObject({ min: 90, h: 0 }); expect(screen.getByRole('heading', { name: 'Trabajar' })).toBeTruthy(); expect(text('consejo-trabajo')).toBe('Es lo que te conviene hoy. Con el entreno llegas a 10.000 pasos.'); expect(w.run()).toBeNull();
  });
  test('en Trabajar, si tienes puesto otra cosa, ofrece usarlo', async () => { const w = await open({ log: log.slice(0, 1), min: 30, h: 3 }); await on(w, 9); await w.tap('Trabajar'); expect(text('consejo-trabajo')).toBe('Hoy te conviene: 90 min en llano.'); await w.tap('Ponerlo'); expect(w.me()).toMatchObject({ min: 90, h: 0 }); expect(button('Ponerlo')).toBeNull(); });
  test('si la semana anterior fue corta, la repite y lo dice', async () => { const w = await open({ i: 7, log: [made(5, 'Cuestas de fuerza', true)] }); await on(w, 8); expect(title()).toBe('Base'); expect(text('consejo')).toBe('Repites la semana 2: la última fue corta.'); });
  test('en Datos, cómo va el mes', async () => { const w = await open({ log, marks: '2026-06-05F' }); await w.tap('Datos'); expect(text('mes')).toBe('días duros1rutas largas0días de fuerza1días de 10.0000'); });
});
test('responder a un día duro cambia los duros y deja igual los suaves', async () => { const w = await open({ i: 3, off: 1 }); await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, el: 2400, sec: 2400 } })); }); await w.pass(1000); await w.tap('Fácil'); expect(w.me()).toMatchObject({ off: 1, steep: 2 }); });

describe('objetivo de 10.000 pasos', () => {
  const walked = (steps: number) => ({ days: { '2026-06-08': { s: 60, km: 1, steps: 11000, up: 0, k: 0 }, '2026-06-10': { s: 3600, km: 2, steps, up: 0, k: 0 } } }), goal = () => screen.getByRole('meter', { name: 'Pasos de hoy' }).getAttribute('aria-valuetext');
  test('en Hoy, lo que llevas y lo que falta, y cuántos días de la semana lo has cumplido', async () => { await open(walked(6200)); expect(goal()).toBe('6.200 de 10.000 pasos'); expect(screen.getByText('Te faltan 3.800 pasos, unos 50 min a 2,4 km/h.')).toBeTruthy(); expect(screen.getByText(/Objetivo cumplido 1 de 2 días\. \d/)).toBeTruthy(); });
  test('cada día empieza de cero', async () => { const w = await open(walked(10400)); expect(screen.getByText('Objetivo de pasos cumplido.')).toBeTruthy(); expect(screen.getByText(/Objetivo cumplido 2 de 2 días\. \d/)).toBeTruthy(); vi.setSystemTime(new Date(2026, 5, 11, 7)); await w.pass(1000); expect(goal()).toBe('0 de 10.000 pasos'); });
  test('en Trabajar, al elegir los minutos', async () => { const w = await open(walked(6200)); await w.tap('Trabajar'); expect(text('pasos-que-faltan')).toBe('Te faltan 3.800 pasos, unos 50 min a 2,4 km/h.'); });
  test('los minutos cambian con la velocidad: la de la tarea elegida o, si la banda se mueve, la que lleva', async () => {
    const w = await open(walked(5000)); await w.tap('Trabajar'); const say = () => text('pasos-que-faltan'); expect(say()).toMatch(/60 min a 2,4/);
    act(() => { screen.getByRole('radio', { name: 'Llamadas' }).click(); }); expect(say()).toMatch(/55 min a 3,2/); act(() => { screen.getByRole('radio', { name: 'Revisar' }).click(); }); expect(say()).toMatch(/70 min a 2,0/);
    await w.connect(4.8); expect(say()).toMatch(/a 4,8 km\/h/);
  });
  test('en Datos, una línea en la gráfica de pasos', async () => { const w = await open(walked(6200)); await w.tap('Datos'); expect(document.querySelector('[data-mark]')).toBeNull(); act(() => { screen.getByRole('radio', { name: 'Pasos' }).click(); }); expect(document.querySelector('[data-mark]')).toBeTruthy(); expect(screen.getByText(/La línea es tu objetivo/)).toBeTruthy(); });
});

test('el desplegable de tramos los lista y explica, sin repetir la gráfica', async () => {
  const w = await open({ i: 1 }); await w.tap('Cómo es esta sesión'); expect(screen.getAllByText(/^4,0 km\/h y (9|10|11) %$/)).toHaveLength(4); expect(text('por-que')).toMatch(/inclinado/);
  expect(screen.queryByRole('button', { name: 'Previsualizar' })).toBeNull(); expect(screen.getAllByRole('img', { name: 'Perfil de la sesión' })).toHaveLength(1); expect(document.querySelectorAll('[data-testid=por-dentro] [data-i]')).toHaveLength(0);
});

describe('textos que dependen de lo que pasa', () => {
  test.each([['un día duro', 1, 2400, /cuesta de tus días duros/], ['uno suave', 0, 3000, /cuesta de tus días suaves/], ['media sesión', 1, 5, /^Se guarda con la sesión\.$/]] as const)('al terminar %s dice qué cambia tu respuesta', async (_, i, el, says) => {
    const w = await open({ i }); await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, el, sec: el, over: true } })); }); await w.pass(600); expect(screen.getByRole('heading', { name: '¿Cómo ha ido?' }).nextElementSibling?.textContent).toMatch(says);
  });
  test('sin tocar la gráfica, el hueco da el tramo más duro', async () => { await open({ i: 1 }); expect(text('ajustes-tramo')).toBe('Lo más duro: 4,0 km/h y 11 %'); });
  test('el esfuerzo de una ruta va con palabras', async () => { const w = await open(); await w.tap('Rutas'); await w.tap(/^O Cebreiro/); const group = screen.getByRole('group', { name: 'esfuerzo' }), seen = [group.querySelector('output')?.textContent]; for (let n = 0; n < 4; n++) { await w.tap('Subir esfuerzo'); seen.push(group.querySelector('output')?.textContent); } expect(seen).toEqual(['Normal', 'Un poco más duro', 'Más duro', 'Bastante más duro', 'Mucho más duro']); });
});

describe('caminar con chaleco', () => {
  const kilos = (n: string) => { act(() => { screen.getByRole('radio', { name: n }).click(); }); }, kcal = () => Number(/(\d+)$/.exec(text('previsto'))?.[1]), no = 'Más tiempo o chaleco', hills = { i: 1, kg: 80, log: [made(8, 'Base')] };
  const pick = (name: RegExp) => { act(() => { screen.getByRole('radio', { name }).click(); }); }, on = (name: RegExp) => screen.getByRole('radio', { name }).getAttribute('aria-checked') === 'true';
  test('dice si conviene y por qué; si te lo pones, pregunta si ajustar la cuesta y lo recalcula todo', async () => {
    const w = await open(hills), plain = kcal(); expect(text('ajustes-tramo')).toMatch(/4,0 km\/h y 11 %/); await w.tap(no); expect(text('chaleco')).toMatch(/^Aún puedes subir la cuesta/); expect(screen.queryByText('¿Ajustar la cuesta al chaleco?')).toBeNull(); kilos('8');
    expect(button('Chaleco de 8 kg')).toBeTruthy(); expect(screen.getByText('¿Ajustar la cuesta al chaleco?')).toBeTruthy(); expect(on(/^Sí, al 9/)).toBe(true); expect(text('chaleco')).toBe('Te costará lo mismo que sin chaleco.'); expect(text('ajustes-tramo')).toMatch(/4,0 km\/h y 9 %/); expect(Math.abs(kcal() / plain - 1)).toBeLessThan(.04);
    pick(/^No, al 11/); expect(text('chaleco')).toBe('Te costará más de lo previsto.'); expect(text('ajustes-tramo')).toMatch(/y 11 %/); expect(kcal() / plain).toBeGreaterThan(1.05); await w.tap('Empezar'); expect(Math.max(...w.run()!.work.t.map(x => x[2]))).toBe(11);
  });
  test('pregunta en cada sesión: la respuesta no se queda para la siguiente', async () => { const w = await open(hills); await w.tap(no); kilos('8'); pick(/^No/); await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, over: true } })); }); await w.tap('No guardar esta sesión'); await w.tap(no); kilos('8'); expect(on(/^Sí/)).toBe(true); });
  test('se camina con lo recalculado, sigue siendo un día duro y queda en la sesión', async () => {
    const w = await open({ ...hills, i: 6 }); await w.tap(no); kilos('10'); await w.tap('Empezar'); expect(w.run()).toMatchObject({ vest: 10 }); expect(Math.max(...w.run()!.work.t.map(x => x[2]))).toBe(12);
    act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, el: 2700, sec: 2700, over: true } })); }); await w.pass(600); expect(document.body.textContent).toMatch(/Sesión completa, con 10 kg de chaleco\./); await w.tap('En su punto'); expect(w.me().log.at(-1)).toMatchObject({ v: 10, n: 'Cuestas de fuerza', hard: true });
  });
  test('en el tope de cuesta lo recomienda, y entonces lo marcado es no bajarla', async () => { const w = await open({ ...hills, steep: 6 }); await w.tap('¿Chaleco de 6 kg?'); expect(text('chaleco')).toBe('Ya no hay más cuesta que subir: toca sumar peso.'); expect(screen.getByRole('radio', { name: 'Sin' }).getAttribute('aria-checked')).toBe('true'); kilos('6'); expect(on(/^No, al 14/)).toBe(true); expect(text('chaleco')).toBe('Te costará más que sin él: es lo que toca.'); expect(text('ajustes-tramo')).toMatch(/y 14 %/); pick(/^Sí, al 13/); expect(text('ajustes-tramo')).toMatch(/y 13 %/); });
  test('la siguiente empieza sin él, y descartar también lo quita', async () => { const w = await open(hills); await w.tap(no); kilos('6'); await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, over: true } })); }); await w.tap('No guardar esta sesión'); expect(button(no)).toBeTruthy(); await w.walk(); expect(w.run()).not.toHaveProperty('vest'); });
  test('en Trabajar y en las rutas solo cuenta: la cuesta la eliges tú', async () => { const w = await open({ kg: 80 }); await w.tap('Trabajar'); const plain = kcal(), top = text('ajustes-tramo'); await w.tap('Chaleco'); kilos('8'); expect(kcal() / plain).toBeGreaterThan(1.05); expect(text('ajustes-tramo')).toBe(top); await w.tap('Rutas'); await w.tap(/^O Cebreiro/); expect(button('Chaleco de 8 kg')).toBeTruthy(); });
  test('en la sesión guardada se lee', async () => { const w = await open({ log: [{ d: +new Date(2026, 5, 9), s: 1800, n: 'Base', r: 0, v: 7 }] }); await w.tap('Datos'); await w.tap(/^Base/); expect(text('sesion')).toMatch(/Con 7 kg de chaleco\./); });
});

describe('sorpresas a mitad de sesión', () => {
  // Busca una hora de empezar en la que toque sorpresa, y lleva la sesión hasta justo antes.
  const ready = async (kind: 'wall' | 'sprint', more: object = {}) => {
    const w = await open({ i: 1, auto: true, log: [made(8, 'Base')], ...more }); await w.connect(3); await w.tap('Empezar'); const run = w.run()!, all = Array.from({ length: 200 }, (_, n) => run.start - n * 1000).map(start => ({ start, gift: surpriseOf({ ...run, start }) })), { start, gift: found } = all.find((x): x is { start: number; gift: Surprise } => x.gift?.kind === kind)!;
    act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, start, el: found.at - 3, sec: 1000 } })); }); await w.pass(4500); return { w, found };
  };
  test('sale sola, se acepta con un toque y la cinta cambia al momento; después sigue lo que tocaba', async () => {
    const { w, found } = await ready('wall'), before = w.run()!.work.t; expect(text('suelo')).toMatch(/^¿Un muro\?2 min al 14/); expect(button('Parar')).toBeTruthy(); const sent = w.orders().length; await w.pass(3000); expect(w.orders()).toHaveLength(sent);
    await w.tap('Vamos'); await w.pass(1500); expect(w.orders().slice(sent)).toContain('03 8c 00'); expect(w.run()!.work.t).toHaveLength(before.length + 2); expect(w.run()!.work.t.some(x => x[0] === 2 && x[1] === found.leg[1] && x[2] === 14)).toBe(true); expect(button('Vamos')).toBeNull(); expect(button('Ajustar')).toBeTruthy();
    act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, over: true } })); }); await w.pass(600); expect(document.body.textContent).toMatch(/con un muro de propina\./);
  });
  test('si dices que no, o no contestas, no pasa nada y no vuelve a salir', async () => {
    const { w } = await ready('sprint'), t = w.run()!.work.t, sent = w.orders().length; expect(text('suelo')).toMatch(/^¿Un esprint\?/); await w.tap('Hoy no'); await w.pass(3000); expect(button('Vamos')).toBeNull(); expect(w.run()!.work.t).toEqual(t); expect(w.orders()).toHaveLength(sent);
  });
  test('un toque que iba para el botón de antes no la acepta', async () => { const { w } = await ready('wall'), t = w.run()!.work.t; act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, offer: { ...s.run.offer!, until: s.run.el + 19.5 } } })); }); await w.tap('Vamos'); expect(w.run()!.work.t).toEqual(t); expect(button('Vamos')).toBeTruthy(); await w.pass(1500); await w.tap('Vamos'); expect(w.run()!.taken).toBe('wall'); });
  test('sin la cinta conectada no sale, y no tapa el botón de conectar', async () => { const w = await open({ i: 1, log: [made(8, 'Base')] }); await w.tap('Empezar'); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, asked: true, offer: { kind: 'wall', at: 1, until: 900, leg: [2, 4, 14], ask: '¿Un muro?', text: 'x', said: '' } } })); }); await w.pass(600); expect(button('Vamos')).toBeNull(); expect(button('Ajustar')).toBeTruthy(); });
  test('se va sola a los 20 segundos', async () => { const { w } = await ready('wall'), t = w.run()!.work.t; await w.pass(21000); expect(button('Vamos')).toBeNull(); expect(w.run()!.work.t).toEqual(t); });
});
describe('el viaje', () => {
  const days = (up: number) => ({ '2026-06-10': { s: 3600, km: 3, steps: 0, up, k: 0 } });
  test('se elige en Hoy, cuenta desde ese día y se puede cambiar', async () => {
    const w = await open({ log: [made(8, 'Base')], days: days(640) }); expect(text('viaje')).toBe(''); await w.tap(/^El Mulhacén desde Capileira/); expect(w.me().trip).toBe('mulhacen@2026-06-10'); expect(text('viaje')).toBe('640 de 2.043 mTe faltan 74 m para la Hoya del Portillo.');
    await w.tap('Cambiar de viaje'); await w.tap(/^El Camino desde Sarria/); expect(w.me().trip).toBe('mulhacen@2026-06-10,sarria@2026-06-10'); expect(text('viaje')).toBe('3,0 de 114 kmTe faltan 19,0 km para Portomarín.');
  });
  test('al caminar, arriba dice lo que falta; al terminar, lo que has pasado', async () => {
    const w = await open({ log: [made(8, 'Base')], days: days(700), trip: 'mulhacen@2026-06-10' }); await w.walk(); expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('A 14 m de la Hoya del Portillo');
    act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, el: 180, sec: 180, up: 30, over: true } })); w.storage.setState(s => ({ me: { ...s.me, days: days(730) } })); }); await w.pass(600); expect(document.body.textContent).toMatch(/Has pasado la Hoya del Portillo\. Te faltan 334 m para el Refugio Poqueira\./);
  });
  test('sin viaje, al caminar sale el nombre de la sesión', async () => { const w = await open(); await w.walk(); expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Corta'); });
  test('volver tras unos días cuenta doble, sin reproches ni rachas', async () => {
    const w = await open({ log: [made(3, 'Base')], days: days(0), trip: 'teide@2026-06-01' }); expect(text('consejo')).toBe('Vuelves tras 7 días: hoy lo que camines cuenta doble en tu viaje.'); expect(document.body.textContent).not.toMatch(/racha/i);
    await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, el: 180, sec: 180, up: 50, over: true } })); w.storage.setState(s => ({ me: { ...s.me, days: days(50) } })); }); await w.pass(600); expect(document.body.textContent).toMatch(/Hoy cuenta doble\. Te faltan 900 m/); await w.tap('En su punto'); expect(text('viaje')).toMatch(/^100 de 3\.715 m/);
  });
  test('y sin viaje elegido, recuerda que 20 minutos ya cuentan', async () => { await open({ log: [made(3, 'Base')] }); expect(text('consejo')).toBe('Vuelves tras 7 días: hoy, con 20 minutos ya cuenta.'); });
});
describe('tres formas de la misma sesión', () => {
  const pick = (name: string) => { act(() => { screen.getByRole('radio', { name }).click(); }); }, slopes = () => within(screen.getByTestId('por-dentro')).getAllByText(/km\/h y/).map(x => Number(/y (\d+)/.exec(x.textContent ?? '')?.[1])).filter(x => x > 5);
  test('se elige encima de la gráfica, cambia al momento y cuesta lo mismo; por defecto, la que va de más a menos', async () => {
    const w = await open({ i: 1, kg: 75, log: [made(8, 'Base')] }); await w.tap('Cómo es esta sesión'); expect(screen.getByRole('radio', { name: 'Bajando' }).getAttribute('aria-checked')).toBe('true'); expect(slopes()).toEqual([11, 10, 10, 9]); expect(text('por-que')).toMatch(/^Lo más duro, al principio\. Luego afloja\./); const plain = text('previsto');
    pick('Pirámide'); expect(slopes()).toEqual([9, 11, 11, 9]); expect(text('por-que')).toMatch(/^Sube hasta la mitad/); expect(text('previsto').slice(0, 5)).toBe(plain.slice(0, 5)); pick('Alterna'); expect(slopes()).toEqual([9, 13, 8, 12]); await w.tap('Empezar'); expect(w.run()!.work.t.map(x => x[2]).filter(x => x > 5)).toEqual([9, 13, 8, 12]); expect(w.run()!.work.n).toBe('Cuestas de fuerza');
  });
  test('la siguiente vuelve a la de siempre, y el paseo y trabajar no tienen', async () => {
    const w = await open({ i: 1 }); pick('Alterna'); await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, over: true } })); }); await w.tap('No guardar esta sesión'); expect(screen.getByRole('radio', { name: 'Bajando' }).getAttribute('aria-checked')).toBe('true'); await w.tap('Trabajar'); expect(screen.queryByRole('radio', { name: 'Bajando' })).toBeNull();
  });
  test('la corta dura 20 minutos y cuenta para la semana', async () => {
    const w = await open({ i: 1, log: [made(8, 'Base')] }); await w.tap('Más tiempo o chaleco'); pick('20'); expect(button('20 min')).toBeTruthy(); expect(text('previsto')).toMatch(/^min20/); expect(text('mas-tiempo')).toBe('La versión corta: cuenta igual para la semana.'); await w.tap('Empezar');
    act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, el: 1200, sec: 1200, over: true } })); }); await w.pass(600); expect(document.body.textContent).toMatch(/Llevas 1 de 2 días duros/);
  });
});
describe('más tiempo', () => {
  const pick = (name: string) => { act(() => { screen.getByRole('radio', { name }).click(); }); };
  test('si esta semana no se ha entrenado, lo propone; al elegirlo cambia la sesión y se camina así', async () => {
    const w = await open(); await on(w, 13); await w.tap('¿15 min más?'); expect(text('mas-tiempo')).toBe('Esta semana aún no has entrenado. Para volver, poco a poco.'); expect(text('previsto')).toMatch(/^min62/); expect(screen.getByRole('radio', { name: '62' }).getAttribute('aria-checked')).toBe('true');
    pick('77'); expect(button('77 min')).toBeTruthy(); expect(text('previsto')).toMatch(/^min77/); expect(text('mas-tiempo')).toBe('Los minutos de más van al mismo ritmo.'); await w.tap('Empezar'); expect(w.run()!.work).toMatchObject({ n: 'Ruta larga', more: 15 });
  });
  test('se puede pedir aunque no lo proponga, junto al chaleco, y la siguiente vuelve a lo previsto', async () => {
    const w = await open({ log: [made(8, 'Base')], kg: 80 }); await on(w, 9); await w.tap('Más tiempo o chaleco'); expect(screen.getByText('¿Más tiempo? No hace falta')).toBeTruthy(); pick('68'); pick('8'); expect(button('68 min y chaleco de 8 kg')).toBeTruthy(); expect(text('mas-tiempo')).toBe('Los minutos de más van suaves, al final.');
    await w.walk(); act(() => { w.runs.setState(s => ({ run: s.run && { ...s.run, over: true } })); }); await w.tap('No guardar esta sesión'); expect(text('previsto')).toMatch(/^min38/);
  });
});
test('varias etapas seguidas: se suman desde la elegida, sin pasar de la última', async () => {
  const w = await open(); await w.tap('Rutas'); await w.tap(/^Alpe/); act(() => { screen.getByRole('radio', { name: '4' }).click(); }); const alone = text('previsto'); expect(text('etapa')).toMatch(/^Etapa 4\./); expect(text('seguidas')).toMatch(/Solo esta etapa/); await w.tap('Subir etapas seguidas'); expect(text('seguidas')).toMatch(/Etapas 4 y 5/); expect(text('etapa')).toMatch(/^Etapas 4 y 5/); expect(text('previsto')).not.toBe(alone); expect(screen.getByRole('button', { name: 'Subir etapas seguidas' })).toHaveProperty('disabled', true);
  await w.tap('Empezar las etapas 4 y 5'); expect(w.run()!.work).toMatchObject({ n: 'Alpe d’Huez: etapas 4 y 5', id: 'a4' });
});
describe('pantallas', () => {
  test('Hoy: la sesión que toca, con una sola acción principal', async () => { await open({ i: 1 }); expect(screen.getByRole('heading', { name: 'Cuestas de fuerza' })).toBeTruthy(); expect(text('cual')).toMatch(/^Día duro: llevas 0 de 2/); expect(button('Empezar')).toBeTruthy(); });
  test('Hoy: elegir otra sesión del plan y volver', async () => { const w = await open({ i: 1 }); await w.tap('Elegir otra sesión del plan'); act(() => { fireEvent.click(screen.getAllByRole('button', { name: /^Intervalos 3\+3/ })[0]!); }); expect(screen.getByRole('heading', { name: 'Intervalos 3+3' })).toBeTruthy(); expect(text('cual')).toMatch(/^Semana 1: coger ritmo\. /); await w.tap('Lo de hoy'); expect(screen.getByRole('heading', { name: 'Cuestas de fuerza' })).toBeTruthy(); }, 10000);
  test('Datos vacíos: dice qué habrá y cómo empezar', async () => { const w = await open(); await w.tap('Datos'); expect(screen.getByText(/Aún no hay nada que contar/)).toBeTruthy(); await w.tap('Ver la sesión de hoy'); expect(button('Empezar')).toBeTruthy(); });
  test('Rutas: se abre por la primera etapa sin hacer, y se puede cambiar de etapa', async () => { const w = await open({ log: [{ d: 1, s: 60, ok: true, id: 'c1' }] }); await w.tap('Rutas'); await w.tap(/^O Cebreiro/); expect(screen.getByRole('heading', { name: /La Faba a Laguna de Castilla/ })).toBeTruthy(); act(() => { fireEvent.click(screen.getByRole('radio', { name: /^3/ })); }); expect(screen.getByRole('heading', { name: /Laguna de Castilla a O Cebreiro/ })).toBeTruthy(); });
  test('Trabajar: la tarea y los minutos se recuerdan', async () => { const w = await open(); await w.tap('Trabajar'); act(() => { fireEvent.click(screen.getByRole('radio', { name: 'Revisar' })); fireEvent.click(screen.getByRole('radio', { name: '45' })); }); expect([w.me().d, w.me().min]).toEqual([1, 45]); });
  test('Trabajar: una sesión de dos horas empieza y dice lo que queda', async () => { const w = await open(); await w.tap('Trabajar'); act(() => { fireEvent.click(screen.getByRole('radio', { name: '120' })); }); expect(w.stored().min).toBe(120); await w.tap('Empezar'); await w.pass(500); expect(screen.getByText('Quedan 2 h')).toBeTruthy(); });
  test('Ajustes: un peso imposible no se guarda', async () => { const w = await open({ kg: 70 }); await w.tap('Ajustes'); const field = screen.getByLabelText(/Peso/); act(() => { fireEvent.change(field, { target: { value: '7' } }); fireEvent.blur(field); }); expect(w.me().kg).toBe(70); act(() => { fireEvent.change(field, { target: { value: '74,5' } }); fireEvent.blur(field); }); expect(w.me().kg).toBe(74.5); });
});
