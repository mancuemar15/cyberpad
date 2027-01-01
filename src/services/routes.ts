// Rutas propias: añadirlas desde un GPX, quitar sus bajadas y borrarlas.
import { dec, num } from '../domain/format.ts';
import type { Route } from '../domain/gpx.ts';
import { asGroup, readGpx, routeId, toRoute } from '../domain/gpx.ts';
import type { Stage } from '../domain/routes.ts';
import { ROUTES } from '../domain/routes.ts';
import { keep, mark, patch, soon } from './storage/save.ts';
import { me } from './storage/state.ts';

const MAX = 3e7;                                           // bytes
function put(id: string, v: Route | null) {
  const { routes } = me(); patch({ routes: { ...routes, [id]: { at: Math.max(Date.now(), (routes[id]?.at ?? 0) + 1), v } } });
  mark('routes', id); keep(); soon(0);
}

// Devuelve lo que ha pasado, para contarlo.
export async function addRoute(file: File): Promise<string> {
  try {
    if (file.size > MAX) throw new Error('Ese archivo es demasiado grande.');
    const { gap, ...r } = toRoute(readGpx(await file.text())), id = routeId(r); put(id, r); const n = asGroup(id, r).stages.length;
    return `Añadida: ${r.n}, ${dec(r.km, 1)} km y ${num(r.up)} m de subida${n > 1 ? `, en ${n} etapas` : ''}.${gap ? ` El archivo tenía ${gap} km sin datos, que no cuentan.` : ''}`;
  } catch (e) { return e instanceof Error ? e.message : 'No se ha podido leer.'; }
}
// Con o sin bajadas cambian las etapas: se sigue por la primera que empiece cerca de donde estaba.
export function toggleDowns(stage: Stage) {
  const id = stage.own, old = id ? me().routes[id]?.v : null; if (!id || !old) return;
  const r = { ...old, skip: !old.skip }, all = asGroup(id, r).stages; put(id, r);
  patch({ r: (all.find(x => (x.to ?? 0) > (stage.from ?? 0)) ?? all[0])?.id ?? me().r }); keep();
}
export function removeRoute(id: string) { put(id, null); patch({ r: ROUTES[0]?.stages[0]?.id ?? '' }); keep(); }
