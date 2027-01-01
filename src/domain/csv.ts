// Sesiones para una hoja de cálculo en español: punto y coma entre columnas y coma decimal.
import { clock, stamp } from './format.ts';
import type { Feel } from './progress.ts';
import type { Session } from './saved.ts';
import { goal } from './workout.ts';

export const FEEL: Record<Feel, string> = { 1: 'Fácil', 0: 'En su punto', [-1]: 'Muy duro' };
export const mean = (x: Session) => x.s ? (x.km ?? 0) / x.s * 3600 : 0;   // velocidad media

const n = (x: number | undefined, f: number) => x === undefined ? '' : String(Math.round(x * 10 ** f) / 10 ** f).replace('.', ',');
const yes = (x: boolean | undefined) => x === undefined ? '' : x ? 'Sí' : 'No';
const quoted = (x: string) => x.replaceAll('"', '""');
const cell = (x: string) => /^[=+\-@\t]/.test(x) && !/^-?[\d,]+$/.test(x) ? `"'${quoted(x)}"` : /[";\n\r]/.test(x) ? `"${quoted(x)}"` : x;   // un nombre pegado no puede colar una fórmula

const HEAD = ['Inicio', 'Guardada', 'Sesión', 'Tipo', 'Minutos', 'Km', 'Velocidad media (km/h)', 'Subida (m)', 'Pasos', 'Kcal', 'Cómo fue', 'Al menos la mitad', 'Medida por la cinta', 'Ritmo y cuesta', 'Chaleco (kg)'];
export const table = (log: readonly Session[]) => '\ufeff' + [HEAD, ...log.map(x => [
  x.a ? stamp(x.a) : '', x.d ? stamp(x.d) : '', x.n ?? '', x.desk ? 'Trabajar' : x.id ? 'Ruta o reto' : 'Entreno', n(x.s / 60, 1), n(x.km, 2), n(mean(x), 1), n(x.up, 0), n(x.steps || undefined, 0), n(x.k || undefined, 0),
  x.desk || x.r === undefined ? '' : FEEL[x.r], yes(x.ok), yes(x.m), (x.p ?? []).map(q => `${clock(q[0])} ${goal(q)}`).join(' | '), n(x.v, 0),
])].map(r => r.map(cell).join(';')).join('\r\n');
