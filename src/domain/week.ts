// La semana, de lunes a domingo, con los minutos repartidos por esfuerzo.
import type { AllDays } from './days.ts';
import { dayOf } from './days.ts';
import type { Zone } from './effort.ts';
import { load, ZONE_NAMES } from './effort.ts';
import { dayKey } from './format.ts';
import { GOAL } from './limits.ts';
import type { Leg } from './workout.ts';
import { byZone } from './workout.ts';

export type Pace = readonly [second: number, kmh: number, inc: number];   // desde qué segundo se fue a ese ritmo
export const legsOf = (x: { s: number; p?: readonly Pace[] }): Leg[] => (x.p ?? []).map((q, j, p): Leg => [((p[j + 1]?.[0] ?? x.s) - q[0]) / 60, q[1], q[2]]).filter(y => y[0] > 0);

export interface WeekDay { key: string; date: Date; today: boolean; zones: Record<Zone, number>; rest: number; minutes: number; steps: number; km: number; up: number; kcal: number }
interface Walked { d: number; s: number; p?: readonly Pace[]; v?: number }
interface Source extends AllDays { log: readonly Walked[]; kg?: number }

export function weekOf(saved: Source, now = new Date(), back = 0): WeekDay[] {
  const today = dayKey(now), sessions = Map.groupBy(saved.log.slice(-200), x => dayKey(new Date(x.d)));
  return Array.from({ length: 7 }, (_, j) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 + j - back * 7, 12), key = dayKey(date), day = dayOf(saved, key);
    const zones = { easy: 0, mid: 0, hard: 0 }, minutes = day.s / 60;
    for (const x of sessions.get(key) ?? []) { const z = byZone(legsOf(x), load(saved.kg ?? 0, x.v)); for (const k of ZONE_NAMES) zones[k] += z[k]; }
    return { key, date, today: key === today, zones, rest: Math.max(0, minutes - zones.easy - zones.mid - zones.hard), minutes, steps: day.steps, km: day.km, up: day.up, kcal: day.k };
  });
}

const SUMS = ['minutes', 'rest', 'steps', 'km', 'up', 'kcal'] as const;
export function sumWeek(week: readonly WeekDay[]) {
  const o = { minutes: 0, rest: 0, steps: 0, km: 0, up: 0, kcal: 0, zones: { easy: 0, mid: 0, hard: 0 }, walked: week.filter(x => x.minutes >= 1).length, reached: week.filter(x => x.steps >= GOAL).length };
  for (const x of week) { for (const f of SUMS) o[f] += x[f]; o.zones.easy += x.zones.easy; o.zones.mid += x.zones.mid; o.zones.hard += x.zones.hard; }
  return o;
}

// Alturas para comparar la subida acumulada, en metros.
const PEAKS = [['la Giralda', 104], ['la Torre Eiffel', 330], ['el Burj Khalifa', 828], ['el Mulhacén', 3479], ['el Teide', 3715], ['el Everest', 8849]] as const;
export function summit(m: number) {
  if (m < 1) return '';
  const next = PEAKS.find(x => x[1] > m), done = PEAKS.filter(x => x[1] <= m).pop(), n = (x: number) => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
  return `En total has subido ${n(m)} m.${done ? ` Ya has pasado ${done[0]}.` : ''}${next ? ` Te faltan ${n(next[1] - m)} m para ${next[0]} (${n(next[1])}\u00a0m).` : ' Más que el Everest desde el nivel del mar.'}`;
}
