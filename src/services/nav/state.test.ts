import { afterEach, describe, expect, test, vi } from 'vitest';

// Abrir la web otra vez en la misma pestaña del navegador es cargar el módulo de nuevo.
const open = async () => { vi.resetModules(); return import('./state.ts'); };
const session = { d: 1000, s: 60, by: 'aparato1' }, other = { d: 1000, s: 60, by: 'aparato2' };
afterEach(() => { sessionStorage.clear(); });

describe('al refrescar', () => {
  test('sigues en la pestaña en la que estabas', async () => { for (const page of ['route', 'desk', 'data', 'more', 'train'] as const) { (await open()).go(page); const { nav, recall } = await open(); recall([]); expect(nav.getState().page).toBe(page); } });
  test('y en lo que tenías abierto: una ruta, otra sesión del plan o una sesión hecha', async () => {
    (await open()).go('route', { routeOpen: true }); let w = await open(); w.recall([]); expect(w.nav.getState()).toMatchObject({ page: 'route', routeOpen: true });
    w.go('train', { view: 7 }); w = await open(); w.recall([]); expect(w.nav.getState()).toMatchObject({ page: 'train', view: 7 });
    w.go('data', { session }); w = await open(); w.recall([other, session]); expect(w.nav.getState().session).toBe(session);
  });
  test('si la sesión abierta ya no está, se queda en Datos', async () => { (await open()).go('data', { session }); const w = await open(); w.recall([other]); expect(w.nav.getState()).toMatchObject({ page: 'data', session: null }); });
});
test('al abrirla de nuevas empieza por Hoy', async () => { const w = await open(); w.recall([]); expect(w.nav.getState()).toMatchObject({ page: 'train', view: null, routeOpen: false }); });
test('si lo guardado está roto o es imposible, empieza por Hoy', async () => { for (const x of ['{', '7', 'null', '{"page":"x"}', '{"page":"train","view":99}', '{"page":"data","session":5}']) { sessionStorage.setItem('cyberpad.pestana', x); const w = await open(); w.recall([]); expect(['train', 'data']).toContain(w.nav.getState().page); expect(w.nav.getState()).toMatchObject({ view: null, session: null }); } });
test('no toca lo guardado en el aparato', async () => { (await open()).go('data'); expect(localStorage.length).toBe(0); });
