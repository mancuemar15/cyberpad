// Esfuerzo, con la fórmula de caminar del ACSM. 1 MET = estar sentado en reposo: docs/adr/0005.
import { clamp, LIMIT } from './limits.ts';

export type Zone = 'easy' | 'mid' | 'hard';
export const ZONES: Record<Zone, { name: string; talk: string }> = {
  easy: { name: 'Suave', talk: 'Puedes charlar sin problema.' },
  mid: { name: 'Medio', talk: 'Hablas con frases completas.' },
  hard: { name: 'Fuerte', talk: 'Solo te salen frases cortas.' },
};
export const ZONE_NAMES = Object.keys(ZONES) as Zone[];

export const met = (kmh: number, inc: number) => (kmh * 1000 / 60 * (.1 + 1.8 * inc / 100) + 3.5) / 3.5;
export const zoneOf = (kmh: number, inc: number): Zone => { const m = met(kmh, inc); return m < 3.6 ? 'easy' : m < 5.7 ? 'mid' : 'hard'; };
// Lo que pide una cuesta andando a 4 km/h: así se colorean las rutas.
export const slopeZone = (grade: number) => zoneOf(4, clamp(grade, LIMIT.inc));
// Calorías totales por minuto (incluyen las que gastarías en reposo), con el peso en kg.
export const kcalMin = (kmh: number, inc: number, kg: number) => met(kmh, inc) * 3.5 * kg / 200;
