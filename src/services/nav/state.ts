// Por dónde se anda en la web. No se guarda: al abrir se empieza siempre por Hoy.
import { createStore } from 'zustand/vanilla';
import type { Session } from '../../domain/saved.ts';
import type { Workout } from '../../domain/workout.ts';

export type Page = 'train' | 'route' | 'desk' | 'data' | 'more';
interface NavState {
  page: Page;
  view: number | null;                                     // sesión del plan que se mira; nada: la que toca
  custom: Workout | null;                                  // entreno pegado
  routeOpen: boolean;                                      // en Rutas, si se está viendo una
  session: Session | null;                                 // en Datos, la sesión abierta
}
const HOME = { view: null, custom: null, routeOpen: false, session: null } as const;
export const nav = createStore<NavState>(() => ({ page: 'train', ...HOME }));
export const go = (page: Page, more: Partial<NavState> = {}) => { nav.setState({ page, ...HOME, ...more }); scrollTo(0, 0); };
