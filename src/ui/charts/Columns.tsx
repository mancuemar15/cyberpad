import type { Zone } from '../../domain/effort.ts';
import { join, vars } from '../vars.ts';
import styles from './Columns.module.css';

// parts, de abajo arriba. Sin zona va en gris. text es lo que se lee encima.
export interface Column { name: string; long: string; value: number; text: string; now?: boolean; parts: readonly { zone?: Zone; value: number }[] }
// Un valor por día. Encima lleva el número, y debajo hay una tabla para quien no ve la gráfica.
// floor: el máximo mínimo, para que un día flojo no parezca enorme. mark: un valor que alcanzar, con una línea.
export function Columns({ label, list, floor = 1, mark }: { label: string; list: readonly Column[]; floor?: number; mark?: number }) {
  const top = Math.max(floor, ...list.map(x => x.value)), height = (x: number) => `${(x / top * 84).toFixed(1)}%`;
  return <figure>
    <div className={styles.columns} aria-hidden>{mark !== undefined && <span data-mark className={styles.mark} style={vars({ '--h': height(mark) })} />}{list.map(x => <div key={x.long}>{x.value > 0 && <b>{x.text}</b>}{[...x.parts].reverse().map((p, i) => p.value / top >= .005 && <i key={i} data-zone={p.zone} style={vars({ '--h': height(p.value) })} />)}</div>)}</div>
    <div className={styles.axis} aria-hidden>{list.map(x => <span key={x.long} className={join(x.now && styles.now)}>{x.name}</span>)}</div>
    <table className={styles.table}><caption>{label}</caption><tbody>{list.map(x => <tr key={x.long}><th scope="row">{x.long}</th><td>{x.text}</td></tr>)}</tbody></table>
  </figure>;
}
