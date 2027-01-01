import { createStore } from 'zustand/vanilla';

export interface Account { email: string; access: string; refresh: string; until: number }
interface AccountState {
  account: Account | null;
  doing: 'entering' | 'saving' | null; message: string;    // lo que se está haciendo y cómo acabó lo último
  syncedAt: number; now: number;                           // última vez que se guardó y reloj, para decir hace cuánto
}
export const accounts = createStore<AccountState>(() => ({ account: null, doing: null, message: '', syncedAt: 0, now: Date.now() }));
