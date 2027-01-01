import { createStore } from 'zustand/vanilla';
import type { Pending } from '../../domain/merge.ts';
import type { Me } from '../../domain/saved.ts';
import { restore } from '../../domain/saved.ts';

// Problemas que no deben pasar desapercibidos.
export type Trouble = 'broken' | 'save' | 'cloud';
interface StorageState {
  me: Me; pending: Pending;                                // los datos y lo que falta por subir
  mine: boolean;                                           // esta pestaña tiene el turno y puede guardar
  turn: 'free' | 'busy' | 'taken';                         // busy: la tiene otra pestaña. taken: se la ha quedado otra
  troubles: Partial<Record<Trouble, string>>;
  broken: string | null;                                   // datos ilegibles que se apartaron
}
export const NOTHING: Pending = { log: new Set(), days: new Set(), routes: new Set() };
export const storage = createStore<StorageState>(() => ({ me: restore({}, 'sinnombre'), pending: NOTHING, mine: false, turn: 'free', troubles: {}, broken: null }));
export const me = () => storage.getState().me;
