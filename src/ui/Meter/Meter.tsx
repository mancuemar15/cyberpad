import type { ReactNode } from 'react';
import { Label, Meter as Base } from 'react-aria-components';
import { join, vars } from '../vars.ts';
import styles from './Meter.module.css';

// Cuánto se lleva de un total. text: lo mismo con palabras. Debajo, lo que haya que añadir, en una línea que siempre ocupa su sitio.
export function Meter({ label, value, max, text, children, id }: { label: string; value: number; max: number; text: string; children?: ReactNode; id?: string }) {
  return <Base className={join(styles.meter)} value={Math.min(value, max)} maxValue={max} valueLabel={text} data-testid={id}>
    <span className={styles.head}><Label>{label}</Label><span>{text}</span></span>
    <span className={styles.track}><i style={vars({ '--part': `${(Math.min(1, value / max) * 100).toFixed(1)}%` })} /></span>
    <span className={styles.note}>{children}</span>
  </Base>;
}
