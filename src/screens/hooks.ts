// Cómo leen las pantallas el estado de los servicios: solo el trozo que usan.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { ownGroups } from '../domain/own.ts';
import type { Me } from '../domain/saved.ts';
import type { AllDays } from '../domain/days.ts';
import type { BeltState } from '../services/belt/state.ts';
import { belt, isMoving } from '../services/belt/state.ts';
import { storage } from '../services/storage/state.ts';

export const useBelt = <T,>(pick: (s: BeltState) => T) => useStore(belt, useShallow(pick));
export const useMe = <T,>(pick: (me: Me) => T) => useStore(storage, useShallow(s => pick(s.me)));
export const useDays = (): AllDays & Pick<Me, 'log'> => useMe(me => ({ days: me.days, far: me.far, log: me.log }));
// La hora, que avanza de minuto en minuto. Dibujar no puede mirar el reloj por su cuenta.
export const useNow = () => useBelt(s => Math.floor(s.now / 6e4) * 6e4);
export const useMoving = () => useBelt(s => isMoving(s, s.now));
export function useOwnGroups() { const routes = useMe(me => me.routes); return useMemo(() => ownGroups(routes), [routes]); }

const WIDE = '(min-width: 900px)';                         // el mismo corte que en las hojas de estilo
export const useWide = () => useSyncExternalStore(f => { const m = matchMedia(WIDE); m.addEventListener('change', f); return () => { m.removeEventListener('change', f); }; }, () => matchMedia(WIDE).matches);

// El texto de un botón cambia un momento para decir que ya está.
export function useFlash(ms = 4000) {
  const [text, flash] = useState('');
  useEffect(() => { if (!text) return; const t = setTimeout(() => { flash(''); }, ms); return () => { clearTimeout(t); }; }, [text, ms]);
  return [text, flash] as const;
}
