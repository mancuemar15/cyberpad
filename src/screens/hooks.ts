// Cómo leen las pantallas el estado de los servicios: solo el trozo que usan.
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import type { Coached } from '../domain/coach.ts';
import { advise, adviseWork, planAt } from '../domain/coach.ts';
import { ownGroups } from '../domain/own.ts';
import type { Me } from '../domain/saved.ts';
import type { AllDays } from '../domain/days.ts';
import { dayOf } from '../domain/days.ts';
import { DESK } from '../domain/desk.ts';
import { load } from '../domain/effort.ts';
import { dayKey } from '../domain/format.ts';
import { sayGoal } from '../domain/goal.ts';
import type { BeltState } from '../services/belt/state.ts';
import { belt, isMoving } from '../services/belt/state.ts';
import { tripOf } from '../domain/trip.ts';
import { storage } from '../services/storage/state.ts';
import type { Run } from '../services/workout/state.ts';
import { runs } from '../services/workout/state.ts';

export const useBelt = <T,>(pick: (s: BeltState) => T) => useStore(belt, useShallow(pick));
export const useMe = <T,>(pick: (me: Me) => T) => useStore(storage, useShallow(s => pick(s.me)));
export const useDays = (): AllDays & Pick<Me, 'log' | 'kg'> => useMe(me => ({ days: me.days, far: me.far, log: me.log, kg: me.kg }));
// La hora, que avanza de minuto en minuto. Dibujar no puede mirar el reloj por su cuenta.
export const useNow = () => useBelt(s => Math.floor(s.now / 6e4) * 6e4);
export const useMoving = () => useBelt(s => isMoving(s, s.now));
// A qué velocidad se camina trabajando: la de la banda o, si está quieta, la de la tarea elegida en Trabajar.
function useWorkSpeed() { const chosen = useMe(me => DESK[me.d]?.k ?? 0), moving = useMoving(), live = useBelt(s => s.live.kmh ?? 0); return moving ? live : chosen; }
function useSteps() { const days = useDays(); return dayOf(days, dayKey(new Date(useNow()))).steps; }
// El chaleco y los minutos de más elegidos para la próxima sesión, y cuánto más cuesta moverse con uno.
export const useVest = () => useStore(runs, s => s.vest), useMore = () => useStore(runs, s => s.more), useShape = () => useStore(runs, s => s.shape);
export const useLoad = (vest = 0) => useMe(me => load(me.kg, vest));
// Lo que falta para el objetivo de hoy.
export function useGoal() { const kmh = useWorkSpeed(), steps = useSteps(), log = useMe(me => me.log); return sayGoal(steps, log, kmh); }
// Lo que miran las recomendaciones, y lo que aconsejan hoy.
// El viaje elegido y por dónde va. run: la sesión en marcha.
export function useTrip(run?: Run) { const me = useMe(({ trip, days, far, log, marks }) => ({ trip, days, far, log, marks })), now = useNow(), up = run?.up, km = run?.km; return useMemo(() => tripOf(me, new Date(now), up === undefined || km === undefined ? undefined : { up, km }), [me, now, up, km]); }
export const useCoached = (): Coached => useMe(({ i, off, seed, steep, log, marks }) => ({ i, off, seed, steep, log, marks }));
export function useAdvice() { const me = useCoached(), now = useNow(); return useMemo(() => { const d = new Date(now); return { ...advise(me, d), plan: planAt(me, d) }; }, [me, now]); }
export function useWorkAdvice() { const me = useCoached(), now = useNow(), steps = useSteps(), kmh = useMe(x => DESK[x.d]?.k ?? 0); return adviseWork(me, new Date(now), steps, kmh); }
export function useOwnGroups() { const routes = useMe(me => me.routes); return useMemo(() => ownGroups(routes), [routes]); }

const WIDE = '(min-width: 900px)';                         // el mismo corte que en las hojas de estilo
export const useWide = () => useSyncExternalStore(f => { const m = matchMedia(WIDE); m.addEventListener('change', f); return () => { m.removeEventListener('change', f); }; }, () => matchMedia(WIDE).matches);

// El texto de un botón cambia un momento para decir que ya está.
export function useFlash(ms = 4000) {
  const [text, flash] = useState('');
  useEffect(() => { if (!text) return; const t = setTimeout(() => { flash(''); }, ms); return () => { clearTimeout(t); }; }, [text, ms]);
  return [text, flash] as const;
}
