import type { Zone } from '../../domain/effort.ts';
import { met, ZONE_NAMES, ZONES, zoneOf } from '../../domain/effort.ts';
import { dec } from '../../domain/format.ts';
import { clamp } from '../../domain/limits.ts';
import type { Leg } from '../../domain/workout.ts';
import { total } from '../../domain/workout.ts';
import { join, vars } from '../vars.ts';
import styles from './Profile.module.css';

const tall = ([, kmh, inc]: Leg) => clamp((met(kmh, inc) - 1.6) / 6.2 * 100, [8, 100]);
const size = (x: Leg) => ({ '--w': x[0], '--h': `${tall(x).toFixed(1)}%` } as const);

// Un entreno de un vistazo: el ancho es el tiempo; la altura y el color, el esfuerzo. at: minuto que se señala. picked: tramo elegido; los demás se
// apagan. Sin label es decorativo.
export function Profile({ legs, label, at, picked = null, mini = false }: { legs: readonly Leg[]; label?: string; at?: number; picked?: number | null; mini?: boolean }) {
  return <div className={join(styles.profile, mini && styles.mini, picked !== null && styles.picking)} {...label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }}>
    {legs.map((x, i) => <i key={i} data-i={i} data-picked={i === picked || undefined} data-zone={zoneOf(x[1], x[2])} style={vars(size(x))} />)}
    {at !== undefined && <span className={styles.mark} style={vars({ '--at': `${(at / total(legs) * 100).toFixed(2)}%` })} />}
  </div>;
}

// La tira de la sesión en marcha: lo hecho va teñido y una línea dice dónde estás.
export function Trail({ legs, at }: { legs: readonly Leg[]; at: number }) {
  const ends = legs.map((_, i) => total(legs.slice(0, i + 1)));
  return <div className={styles.trail} aria-hidden>
    {legs.map((x, i) => <i key={i} data-done={at >= (ends[i] ?? 0) || undefined} style={vars(size(x))} />)}
    <span className={styles.mark} style={vars({ '--at': `${(at / total(legs) * 100).toFixed(2)}%` })} />
  </div>;
}

// Cada zona con su nombre: el color nunca va solo. rest: minutos caminados sin sesión.
export function Legend({ zones, rest = 0 }: { zones: Record<Zone, number>; rest?: number }) {
  return <p className={styles.legend}>{ZONE_NAMES.filter(z => zones[z] >= .5).map(z => <span key={z} data-zone={z}>{ZONES[z].name}, {dec(zones[z], 0)} min</span>)}{rest >= 1 && <span>Sin sesión, {dec(rest, 0)} min</span>}</p>;
}
export function Keys({ items }: { items: readonly (readonly [Zone, string])[] }) { return <p className={styles.legend}>{items.map(([z, text]) => <span key={z} data-zone={z}>{text}</span>)}</p>; }
