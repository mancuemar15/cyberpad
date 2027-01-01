import { date, dec, hours, num } from '../../domain/format.ts';
import { GOAL } from '../../domain/goal.ts';
import type { WeekDay } from '../../domain/week.ts';
import { ZONE_NAMES } from '../../domain/effort.ts';
import type { Column } from '../../ui/index.ts';
import { Columns } from '../../ui/index.ts';

export type Metric = 'steps' | 'minutes' | 'km' | 'up';
const SHOW: Record<Metric, { label: string; floor: number; mark?: number; text: (x: number) => string }> = {
  steps: { label: 'Miles de pasos por día', floor: GOAL, mark: GOAL, text: x => dec(x / 1000, 1) },
  minutes: { label: 'Minutos por día, según el esfuerzo', floor: 60, text: x => dec(x, 0) },
  km: { label: 'Kilómetros por día', floor: 2, text: x => dec(x, 1) },
  up: { label: 'Metros de subida por día', floor: 50, text: num },
};
// Un día de la semana por columna. Los minutos van repartidos por esfuerzo; lo demás, de un color.
export function WeekChart({ week, metric = 'minutes' }: { week: readonly WeekDay[]; metric?: Metric }) {
  const { label, floor, mark, text } = SHOW[metric];
  return <Columns label={label} floor={floor} {...mark && { mark }} list={week.map((d): Column => ({
    name: date(d.date, { weekday: 'narrow' }), long: date(d.date, { weekday: 'long' }), value: d[metric], text: text(d[metric]), now: d.today,
    parts: metric === 'minutes' ? [{ value: d.rest }, ...ZONE_NAMES.map(zone => ({ zone, value: d.zones[zone] }))] : [{ zone: 'mid', value: d[metric] }],
  }))} />;
}
export const TOTAL: Record<Metric, (x: number) => string> = { steps: num, minutes: hours, km: x => dec(x, 1), up: num };
