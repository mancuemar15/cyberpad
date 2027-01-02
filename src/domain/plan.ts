// Plan de 4 semanas, con 5 sesiones cada una.
import { clamp, LIMIT } from './limits.ts';
import type { Leg, Workout } from './workout.ts';

const random = (seed: number) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const WARM: readonly Leg[] = [[3, 3, 0], [3, 4, 1]], COOL: readonly Leg[] = [[2, 3.5, 1], [2, 2.5, 0]];
export const times = <T>(n: number, f: (i: number) => readonly T[]) => Array.from({ length: n }, (_, i) => f(i)).flat();

export type Up = (inc: number) => number;                  // aplica el ajuste según cómo fueron las sesiones anteriores
export type Steep = number | null;                         // dureza de los días duros. Nada: aún no se ha ajustado aparte y vale la general
type Week = 0 | 1 | 2 | 3;                                 // la última es de descarga
type ByWeek = readonly [number, number, number, number];
const by = (x: ByWeek, w: Week) => x[w];
interface Session { n: string; why: string; t: (w: Week, up: Up, seed: number) => readonly Leg[] }

export const SESSIONS: readonly [Session, Session, Session, Session, Session] = [
  { n: 'Base', why: 'Ritmo cómodo y sostenido. Es lo que construye el fondo y te deja recuperar para los días duros. Debes poder hablar con frases completas.',
    t: (w, up) => times<Leg>(by([8, 9, 10, 8], w), i => [[5, 4.8, up(i % 2 ? 5 : 3)]]) },
  { n: 'Cuestas de fuerza', why: 'Despacio y muy inclinado: glúteos, gemelos y muslos trabajan de verdad. Apoya todo el pie y empuja con el talón. Si necesitas agarrarte a la mesa, baja la cuesta.',
    t: (w, up) => times<Leg>(by([4, 5, 5, 4], w), () => [[4, 4, up(by([10, 12, 14, 8], w))], [3, 3.5, 2]]) },
  { n: 'Paseo activo', why: 'Recuperación. Muy suave a propósito: sumas movimiento sin sumar cansancio, y puedes hacerlo mientras trabajas.',
    t: () => [[10, 4, 1], [10, 4, 2], [10, 4, 1]] },
  { n: 'Intervalos 3+3', why: 'Tres minutos fuertes y tres suaves, un método japonés probado en ensayos clínicos para mejorar la forma caminando. En los fuertes solo deberías poder decir unas pocas palabras. Si puedes charlar, responde «Fácil» al acabar y la próxima sube la cuesta.',
    t: (w, up) => times<Leg>(by([5, 5, 6, 5], w), () => [[3, 5.5, up(by([6, 7, 8, 5], w))], [3, 3.5, 2]]) },
  { n: 'Ruta larga', why: 'La sesión larga de la semana, con colinas que suben y bajan. Aquí es donde más energía gastas. Empieza conservador.',
    t: (w, up, seed) => {
      const x = random(seed), top = by([6, 7, 8, 6], w), n = by([13, 14, 15, 11], w), peak = n - 3 - (n - 3 + 1) % 2;
      return times<Leg>(n, i => [[4, 4.5, up(i % 2 ? (i === peak ? top : 5 + Math.floor(x() * (top - 5))) : 2 + Math.floor(x() * 3))]]);
    } },
];
export const LONG = 4;                                     // la única con un recorrido al azar
export const HARD_DAYS: readonly number[] = [1, 3];        // cuestas e intervalos: aquí la intensidad es lo que mejora la forma
const REST = 11;                                           // cuesta máxima de los días duros en la semana de descarga
export const WEEKS = ['Semana 1: coger ritmo', 'Semana 2: subir un poco', 'Semana 3: la más dura', 'Semana 4: descarga'] as const;
export const SIZE = WEEKS.length * SESSIONS.length;

// Minutos de más, en bloques de 5. La base y la ruta larga siguen igual. Lo demás se alarga en suave, al final: más rato, no más dureza.
export const MORE = [0, 15, 30, 45] as const, sameAsBefore = (i: number) => i % 5 === 0 || i % 5 === LONG;
const longer = (i: number, more: number, up: Up) => times<Leg>(more / 5, j => [!sameAsBefore(i) ? [5, 4, 1] : [5, i % 5 === LONG ? 4.5 : 4.8, up(j % 2 ? 3 : 5)]]);

export function build(i: number, off: number, seed: number, steep: Steep = null, more = 0): Workout {
  const w = Math.floor(i / 5) % 4 as Week, s = SESSIONS[i % 5 as 0 | 1 | 2 | 3 | 4], hard = HARD_DAYS.includes(i % 5), up: Up = x => clamp(x + (hard ? steep ?? off : off), hard && w === 3 ? [LIMIT.inc[0], REST] : LIMIT.inc);
  return { n: s.n, why: s.why, t: [...WARM, ...s.t(w, up, seed + i), ...longer(i, more, up), ...COOL], ...more > 0 && { more } };
}
