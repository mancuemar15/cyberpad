// Subir o bajar de nivel a mitad de sesión: se elige cuánto debe costar y de ahí sale la cuesta de cada tramo. Por qué así: docs/adr/0019.
import { met, zoneOf } from './effort.ts';
import { dec } from './format.ts';
import { clamp, LIMIT } from './limits.ts';
import type { Leg } from './workout.ts';

export const LEVELS = ['Suave', 'Medio', 'Fuerte', 'Muy fuerte', 'A tope'] as const;
const FROM = [3.6, 5.7, 6.7, 7.5], GOAL = [3.5, 5, 6, 7, 8];       // MET desde los que empieza cada nivel, y los que busca. Medio y Fuerte, como los ritmos de las rutas
const FAST = 5.5;                                          // lo más deprisa que pone la app, en km/h
const counts = (x: Leg, load: number) => zoneOf(x[1], x[2], load) !== 'easy', peak = (t: readonly Leg[], load: number) => Math.max(0, ...t.filter(x => counts(x, load)).map(x => met(x[1], x[2], load)));
export const reach = (t: readonly Leg[]) => Math.max(0, ...t.map(x => x[2]));

// El nivel de una sesión es el de su tramo más duro. Nada: es toda suave.
export function levelOf(t: readonly Leg[], load = 1) { const m = peak(t, load); return m ? FROM.filter(x => m >= x).length : null; }

// La misma sesión a otro nivel. Solo cambian los tramos de esfuerzo, todos en la misma medida; recuperar sigue siendo recuperar.
export function shift(t: readonly Leg[], to: number, load = 1): readonly Leg[] {
  const from = levelOf(t, load), goal = GOAL[to]; if (from === null || from === to || goal === undefined) return t;
  const by = goal - peak(t, load), speed = (m: number, inc: number) => Math.round(clamp((m - 1) * 3.5 / (.1 + 1.8 * inc / 100) / load * .06, [LIMIT.kmh[0], FAST]) * 10) / 10;
  return t.map((x): Leg => {
    if (!counts(x, load)) return x;
    const [min, kmh, was] = x, want = met(kmh, was, load) + by, inc = Math.round(clamp((Math.max(0, want - 1) * 3.5 / (kmh * 1000 / 60) / load - .1) / 1.8 * 100, LIMIT.inc));
    // La velocidad solo se toca cuando la cuesta no da más de sí: al 14 % sube un poco y en llano baja.
    const k = by > 0 && inc === LIMIT.inc[1] ? Math.max(kmh, speed(want, inc)) : by < 0 && inc === LIMIT.inc[0] ? Math.min(kmh, speed(goal, inc)) : kmh;
    return [min, k, inc];
  });
}

// Hasta dónde llega lo que queda. plan: lo previsto. now: lo de ahora.
export function sayLevel(plan: readonly Leg[], now: readonly Leg[], load = 1) {
  if (levelOf(plan, load) === null) return 'Ya no quedan tramos de esfuerzo.'; const fast = (t: readonly Leg[]) => Math.max(...t.filter((_, i) => plan[i] && counts(plan[i], load)).map(x => x[1]));
  const inc = [plan, now].map(x => `${reach(x)}\u00a0%`), kmh = [plan, now].map(x => `${dec(fast(x), 1)}\u00a0km/h`), steeper = inc[0] !== inc[1], faster = plan.some((x, i) => x[1] !== now[i]?.[1]) && kmh[0] !== kmh[1];   // si también cambia la velocidad, se dice siempre
  return faster && steeper ? `Lo que queda, hasta ${kmh[1]} y ${inc[1]}. Estaba a ${kmh[0]} y ${inc[0]}.` : steeper ? `Lo que queda, hasta el ${inc[1]}. Estaba al ${inc[0]}.` : faster ? `Lo que queda, hasta ${kmh[1]}. Estaba a ${kmh[0]}.` : 'Cambia la cuesta de lo que queda. Los tramos suaves siguen igual.';
}

// Cuántos puntos de cuesta ha cambiado la sesión, de media en los tramos de esfuerzo. Haberlo subido solo al final cuenta poco.
export function changed(plan: readonly Leg[] | undefined, now: readonly Leg[]) {
  const all = (plan ?? []).flatMap((x, i) => counts(x, 1) ? [[x[0], (now[i]?.[2] ?? x[2]) - x[2]] as const] : []), time = all.reduce((a, x) => a + x[0], 0); return time ? Math.round(all.reduce((a, x) => a + x[0] * x[1], 0) / time) : 0;
}
