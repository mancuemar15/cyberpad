import { createStore } from 'zustand/vanilla';
import type { Key } from './passkey.ts';

export interface Account { email: string; access: string; refresh: string; until: number }
interface AccountState {
  account: Account | null;
  doing: 'entering' | 'saving' | null; message: string;    // lo que se está haciendo y cómo acabó lo último
  keys: readonly Key[] | null;                             // claves de acceso de la cuenta. Nada: aún no se sabe
  syncedAt: number; now: number;                           // última vez que se guardó y reloj, para decir hace cuánto
}
export const accounts = createStore<AccountState>(() => ({ account: null, doing: null, message: '', keys: null, syncedAt: 0, now: Date.now() }));
