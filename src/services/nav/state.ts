// Por dónde se anda en la web. Se recuerda solo al refrescar, en esta pestaña del navegador: al abrirla de nuevas se empieza por Hoy.
import { createStore } from 'zustand/vanilla';
import { SIZE } from '../../domain/plan.ts';
import type { Session } from '../../domain/saved.ts';
import { isObj, sessionKey } from '../../domain/saved.ts';
import type { Workout } from '../../domain/workout.ts';

const PAGES = ['train', 'route', 'desk', 'data', 'more'] as const, KEY = 'cyberpad.pestana';
export type Page = typeof PAGES[number];
interface NavState {
  page: Page;
  view: number | null;                                     // sesión del plan que se mira; nada: la que toca
  custom: Workout | null;                                  // entreno pegado
  routeOpen: boolean;                                      // en Rutas, si se está viendo una
  session: Session | null;                                 // en Datos, la sesión abierta
  visit: number;                                           // cambia cada vez que se va a algún sitio, aunque sea el mismo
}
const HOME = { view: null, custom: null, routeOpen: false, session: null } as const;
export const nav = createStore<NavState>(() => ({ page: 'train', ...HOME, visit: 0 }));

export function go(page: Page, more: Partial<Omit<NavState, 'visit'>> = {}) {
  nav.setState(s => ({ page, ...HOME, ...more, visit: s.visit + 1 }));
  const { view, routeOpen, session } = nav.getState();
  try { sessionStorage.setItem(KEY, JSON.stringify({ page, view, routeOpen, session: session && sessionKey(session) })); } catch { /* sin almacén: al refrescar se vuelve a Hoy */ }
}
// Vuelve a donde se estaba antes de refrescar.
export function recall(log: readonly Session[]) {
  let o: unknown = null; try { o = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { /* ilegible */ }
  const page = isObj(o) && PAGES.find(x => x === o.page); if (!page) return;
  const { view, routeOpen, session } = o as Record<string, unknown>;
  nav.setState({ page, ...HOME, view: page === 'train' && typeof view === 'number' && Number.isInteger(view) && view >= 0 && view < SIZE ? view : null, routeOpen: page === 'route' && routeOpen === true, session: page === 'data' && log.find(x => sessionKey(x) === session) || null });
}
