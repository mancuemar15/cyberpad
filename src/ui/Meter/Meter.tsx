import type { ReactNode } from 'react';
import { Meter as Base } from 'react-aria-components';
import { join, vars } from '../vars.ts';
import styles from './Meter.module.css';

// Cuánto se lleva de un total: la cifra, la barra y una nota debajo. La nota va fuera de la barra para que la lea el lector de pantalla.
export function Meter({ label, value, max, figure, unit, children, id }: { label: string; value: number; max: number; figure: string; unit: string; children?: ReactNode; id?: string }) {
  return <div className={styles.meter} data-testid={id}>
    <Base aria-label={label} className={join(styles.base)} value={Math.min(value, max)} maxValue={max} valueLabel={`${figure} ${unit}`}>
      <span className={styles.head}><b>{figure}</b> {unit}</span>
      <span className={styles.track}><i style={vars({ '--part': `${(Math.min(1, value / max) * 100).toFixed(1)}%` })} /></span>
    </Base>
    {children && <p className={styles.note}>{children}</p>}
  </div>;
}
