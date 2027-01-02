// Rutas reales por etapas y retos, con la velocidad que mantiene el esfuerzo en cada cuesta. De dónde salen los ritmos: docs/entrenos.md.
import { clamp, LIMIT } from './limits.ts';
import type { Up } from './plan.ts';
import { COOL, times, WARM } from './plan.ts';
import type { Leg, Workout } from './workout.ts';

export type Slope = readonly [km: number, grade: number];
export interface Stage {
  id: string; n: string; title: string; why: string;       // n es el nombre que queda guardado en la sesión; title, el corto
  k?: readonly Slope[]; t?: (up: Up) => readonly Leg[];     // k: pendientes medidas. t: un reto, con sus tramos ya hechos
  exact?: boolean;                                         // los tramos ya son los de verdad y no hace falta variarlos
  own?: string; from?: number; to?: number;                // de una ruta propia: cuál, y de qué km a qué km
}
export interface Group { id: string; name: string; about: string; stages: readonly Stage[] }

// En las rutas la pendiente es la medida; dentro de cada tramo va y viene un punto, sin cambiar la media.
const CAMINO = 'Alturas y distancias de las guías del Camino Francés; el reparto dentro de cada tramo es aproximado.';
const ALPE = 'Pendiente media de cada kilómetro según swi-cycling.com.';
const stage = (id: string, prefix: string, title: string, k: readonly Slope[], why: string): Stage => ({ id, n: `${prefix}: ${title}`, title: title.charAt(0).toUpperCase() + title.slice(1), k, why });
const dare = (id: string, title: string, t: (up: Up) => readonly Leg[], why: string): Stage => ({ id, n: `Reto: ${title}`, title: title.charAt(0).toUpperCase() + title.slice(1), t, why });

export const ROUTES: readonly Group[] = [
  { id: 'cebreiro', name: 'O Cebreiro', about: 'La subida más conocida del Camino de Santiago', stages: [
    stage('c1', 'O Cebreiro 1', 'Las Herrerías a La Faba', [[.6, 2], [.6, 3], [.6, 5], [.5, 10], [.5, 11], [.5, 11]], `Asfalto tranquilo junto al río y, de golpe, kilómetro y medio al 10 % por el bosque. ${CAMINO}`),
    stage('c2', 'O Cebreiro 2', 'La Faba a Laguna de Castilla', [[.6, 10], [.6, 12], [.6, 11], [.6, 10]], `El tramo más duro de la subida, ya sin árboles. ${CAMINO}`),
    stage('c3', 'O Cebreiro 3', 'Laguna de Castilla a O Cebreiro', [[.6, 7], [.6, 6], [.6, 5], [.6, 5]], `La entrada en Galicia: la cuesta afloja hasta la aldea, a 1.300 metros. ${CAMINO}`),
  ] },
  { id: 'alpe', name: 'Alpe d’Huez', about: 'La subida de las 21 curvas', stages: [
    stage('a1', 'Alpe d’Huez 1', 'kilómetros 1 a 3', [[1, 9], [1, 10], [1, 9]], `Lo más duro está al principio, recién salido del valle. ${ALPE}`),
    stage('a2', 'Alpe d’Huez 2', 'kilómetros 4 a 6', [[1, 8], [1, 9], [1, 8]], `Curva tras curva a ritmo constante. ${ALPE}`),
    stage('a3', 'Alpe d’Huez 3', 'kilómetros 7 a 9', [[1, 9], [1, 9], [1, 7]], `Mitad de subida, con un respiro en el último kilómetro. ${ALPE}`),
    stage('a4', 'Alpe d’Huez 4', 'kilómetros 10 a 12', [[1, 8], [1, 9], [1, 9]], `El último bloque serio antes de ver la estación. ${ALPE}`),
    stage('a5', 'Alpe d’Huez 5', 'kilómetros 13 y 14', [[1, 6], [1, 2]], `La llegada, a 1.841 metros. Etapa corta para disfrutarla. ${ALPE}`),
  ] },
  { id: 'lagos', name: 'Lagos de Covadonga', about: 'Con La Huesera, casi el máximo de tu cinta', stages: [
    stage('l1', 'Lagos 1', 'del desvío al bosque', [[1, 9], [1, 10]], 'El arranque desde Covadonga, según los carteles de pendiente de la carretera.'),
    stage('l2', 'Lagos 2', 'La Huesera', [[1, 11], [1, 11], [1.3, 13]], 'Dos kilómetros al 11 % y después La Huesera: 1,3 km al 13 %, casi el máximo de tu cinta. Según los carteles de pendiente de la carretera.'),
  ] },
  { id: 'retos', name: 'Retos', about: 'Como máximo, uno por semana', stages: [
    dare('r1', '300 metros verticales', () => [[37.5, 4, 12]], 'Subir 300 metros de una vez, casi una Torre Eiffel. Una sola cuesta y mucha cabeza: si a los 10 minutos no puedes decir una frase corta, baja la velocidad.'),
    dare('r2', 'pirámide al 14 %', up => [6, 8, 10, 12, 14, 12, 10, 8, 6].map((i): Leg => [3, 4.3, up(i)]), 'La cuesta sube cada 3 minutos hasta el máximo de la cinta y vuelve a bajar. Lo difícil no es la cima, es el 12 % de después.'),
    dare('r3', '4x4 en cuesta', up => times<Leg>(4, () => [[4, 4.8, up(12)], [3, 3.5, 2]]), 'Cuatro bloques de 4 minutos muy fuertes con 3 suaves entre medias. Es de lo más intenso que hay aquí: hazla descansado y nunca dos días seguidos.'),
  ] },
];

// Ritmos: MET que se buscan, tope en llano en km/h y cómo se nota al hablar.
export interface PaceGoal { n: string; met: number; top: number; talk: string }
export const PACES = [
  { n: 'Paseo', met: 4, top: 4, talk: 'Puedes mantener una conversación normal.' },
  { n: 'Firme', met: 5, top: 4.8, talk: 'Dices frases completas, pero no podrías cantar.' },
  { n: 'Fuerte', met: 6, top: 5.5, talk: 'Solo te salen frases cortas.' },
] as const satisfies readonly PaceGoal[];
export const FIRM = PACES[1];
export const EFFORT = [-2, 4] as const;                    // ajuste personal, en pasos de medio MET

// Velocidad para mantener el mismo esfuerzo: en la montaña también frenas cuando se empina. En llano manda el tope: para gastar lo
// mismo habría que ir demasiado deprisa.
export const paceAt = (p: PaceGoal, inc: number, extra = 0) => Math.round(clamp((p.met + extra / 2 - 1) * 3.5 / (.1 + 1.8 * inc / 100) * 60 / 1000, [2, p.top]) * 10) / 10;

const FIRST = ROUTES[0] as Group;
// Grupo y etapa de un identificador. Si ya no existe, los primeros.
export function findStage(id: string, mine: readonly Group[] = []): { group: Group; stage: Stage; index: number } {
  for (const group of [...mine, ...ROUTES]) { const index = group.stages.findIndex(x => x.id === id), s = group.stages[index]; if (s) return { group, stage: s, index }; }
  return { group: FIRST, stage: FIRST.stages[0] as Stage, index: 0 };
}

// Las etapas que se hacen seguidas, desde una. Los retos van de uno en uno.
export const chain = ({ stages }: Group, index: number, count: number) => stages[index]?.k ? stages.slice(index, index + count) : stages.slice(index, index + 1);
export const sayStages = (index: number, count: number) => count > 1 ? `etapas ${index + 1} ${count === 2 ? 'y' : 'a'} ${index + count}` : `etapa ${index + 1}`;

// count: cuántas etapas seguidas, con un solo calentamiento.
export function buildRoute(id: string, pace: number, off: number, mine: readonly Group[] = [], extra = 0, count = 1): Workout {
  const { group, stage: o, index } = findStage(id, mine), all = chain(group, index, count), p = PACES[pace] ?? FIRM, up: Up = x => clamp(x + off, LIMIT.inc);
  const at = (d: number, inc: number): Leg => { const k = paceAt(p, inc, extra); return [Math.max(.1, Math.round(d / k * 600) / 10), k, inc]; };
  const slopes = ({ k = [], exact }: Stage) => exact ? k.map(x => at(...x)) : k.flatMap(([d, g], j) => {
    const w = d >= 1 ? [0, 1, -1, 0] : [1, -1], sign = j % 2 ? -1 : 1;
    return w.map(v => at(d / w.length, clamp(g + v * sign, LIMIT.inc)));
  });
  const body = o.k ? all.flatMap(slopes) : o.t?.(up) ?? [], many = all.length > 1;
  return { n: many ? `${group.name}: ${sayStages(index, all.length)}` : o.n, why: many ? `Seguidas y con un solo calentamiento: ${all.map(x => x.title).join(', ')}.` : o.why, route: true, real: !!o.k, id, t: [...WARM, ...body, ...COOL] };
}
