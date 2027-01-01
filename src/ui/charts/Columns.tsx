import type { Zone } from '../../domain/effort.ts';
import { join, vars } from '../vars.ts';
import styles from './Columns.module.css';

// parts, de abajo arriba. Sin zona va en gris. text es lo que se lee encima.
export interface Column { name: string; long: string; value: number; text: string; now?: boolean; parts: readonly { zone?: Zone; value: number }[] }
// Un valor por día. Encima lleva el número, y debajo hay una tabla para quien no ve la gráfica.
export function Columns({ label, list, floor = 1 }: { label: string; list: readonly Column[]; floor?: number }) {   // floor: el máximo mínimo, para que un día flojo no parezca enorme
  const top = Math.max(floor, ...list.map(x => x.value));
  return <figure>
    <div className={styles.columns} aria-hidden>{list.map(x => <div key={x.long}>{x.value > 0 && <b>{x.text}</b>}{[...x.parts].reverse().map((p, i) => p.value / top >= .005 && <i key={i} data-zone={p.zone} style={vars({ '--h': `${(p.value / top * 84).toFixed(1)}%` })} />)}</div>)}</div>
    <div className={styles.axis} aria-hidden>{list.map(x => <span key={x.long} className={join(x.now && styles.now)}>{x.name}</span>)}</div>
    <table className={styles.table}><caption>{label}</caption><tbody>{list.map(x => <tr key={x.long}><th scope="row">{x.long}</th><td>{x.text}</td></tr>)}</tbody></table>
  </figure>;
}
