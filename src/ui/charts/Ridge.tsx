import type { Place } from '../../domain/gpx.ts';
import type { Silhouette } from '../../domain/ridge.ts';
import { RIDGE, ridge, trace } from '../../domain/ridge.ts';
import { join } from '../vars.ts';
import styles from './Ridge.module.css';

// Perfil de altitud, teñido por lo que cuesta cada rampa. from y to: la etapa, en km; lo demás se apaga. picked: la rampa
// elegida, esté o no en la etapa.
export function Ridge({ route, from = 0, to = route.km, label, large = false, picked = null }: { route: Silhouette; from?: number; to?: number; label: string; large?: boolean; picked?: number | null }) {
  return <svg className={join(styles.ridge, large && styles.large, picked !== null && styles.picking)} viewBox={`0 0 ${RIDGE.width} ${RIDGE.height}`} preserveAspectRatio="none" role="img" aria-label={label} data-testid="perfil">
    {ridge(route, from, to).map((x, i) => <path key={i} d={x.d} data-i={i} data-picked={i === picked || undefined} data-zone={x.on || i === picked ? x.zone : undefined} />)}
  </svg>;
}

const BOX = { width: 400, height: 210, margin: 20 };
// Recorrido desde arriba, con la etapa resaltada.
export function Track({ path, from, to, label }: { path: readonly Place[]; from: number; to: number; label: string }) {   // from y to, de 0 a 1
  const { all, now } = trace(path, from, to, BOX);
  return <svg className={styles.track} viewBox={`0 0 ${BOX.width} ${BOX.height}`} role="img" aria-label={label} data-testid="mapa"><polyline className={styles.all} points={all} /><polyline className={styles.halo} points={now} /><polyline className={styles.now} points={now} /></svg>;
}

// Etapas hechas de una ruta.
export function Steps({ done }: { done: readonly boolean[] }) {
  return <span className={styles.steps} role="img" aria-label={`${done.filter(Boolean).length} de ${done.length} etapas hechas`}>{done.map((x, i) => <i key={i} className={join(x && styles.done)} />)}</span>;
}
