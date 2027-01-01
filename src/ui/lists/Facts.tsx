import type { ReactNode } from 'react';
import { join } from '../vars.ts';
import styles from './lists.module.css';

// Datos sueltos en columnas fijas: un número más largo no mueve a los demás. wide: de dos en dos, para cifras largas.
export function Facts({ items, wide = false, id }: { items: readonly (readonly [name: string, value: ReactNode])[]; wide?: boolean; id?: string }) {
  return <dl className={join(styles.facts, wide && styles.wide)} data-testid={id}>{items.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
