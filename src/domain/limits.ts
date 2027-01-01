// Límites de la CyberPad for Office: nada de lo que hace la web se sale de aquí.
export type Range = readonly [min: number, max: number];
export const LIMIT = { kmh: [1, 6], inc: [0, 14] } as const satisfies Record<string, Range>;
export const clamp = (x: number, [a, b]: Range) => Math.min(b, Math.max(a, x));
export const GOAL = 10000;                                 // pasos al día
