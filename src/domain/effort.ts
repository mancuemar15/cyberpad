// Esfuerzo, con la fórmula de caminar del ACSM. 1 MET = estar sentado en reposo: docs/adr/0005.
import { clamp, LIMIT } from './limits.ts';

export type Zone = 'easy' | 'mid' | 'hard';
export const ZONES: Record<Zone, { name: string }> = {
  easy: { name: 'Suave' },
  mid: { name: 'Medio' },
  hard: { name: 'Fuerte' },
};
export const ZONE_NAMES = Object.keys(ZONES) as Zone[];

// Cuánto más cuesta moverse con chaleco: 1,1 si pesa el 10 % de tu peso. En reposo no gasta. Sin saber tu peso, 1.
export const load = (kg: number, vest = 0) => kg ? (kg + vest) / kg : 1;
export const met = (kmh: number, inc: number, load = 1) => (kmh * 1000 / 60 * (.1 + 1.8 * inc / 100) * load + 3.5) / 3.5;
export const zoneOf = (kmh: number, inc: number, load = 1): Zone => { const m = met(kmh, inc, load); return m < 3.6 ? 'easy' : m < 5.7 ? 'mid' : 'hard'; };
// Al revés: la cuesta a la que una velocidad cuesta want MET, y la velocidad a la que los cuesta una cuesta. Sin redondear ni limitar.
export const slopeFor = (want: number, kmh: number, load = 1) => (Math.max(0, want - 1) * 3.5 / (kmh * 1000 / 60) / load - .1) / 1.8 * 100;
export const speedFor = (want: number, inc: number, load = 1) => Math.max(0, want - 1) * 3.5 / (.1 + 1.8 * inc / 100) / load * .06;
export const FAST = 5.5;                                   // lo más deprisa que pone la app por su cuenta, en km/h
// Lo que pide una cuesta andando a 4 km/h: así se colorean las rutas.
export const slopeZone = (grade: number) => zoneOf(4, clamp(grade, LIMIT.inc));
// Calorías totales por minuto (incluyen las que gastarías en reposo), con el peso y el chaleco en kg.
export const kcalMin = (kmh: number, inc: number, kg: number, vest = 0) => met(kmh, inc, load(kg, vest)) * 3.5 * kg / 200;
