import type { ReactNode } from 'react';
import { Button, Disclosure, DisclosurePanel, Heading } from 'react-aria-components';
import { Icon } from '../Icon/Icon.tsx';
import { join } from '../vars.ts';
import styles from './lists.module.css';

export function Rows({ children, label, id }: { children: ReactNode; label?: string; id?: string }) { return <div className={styles.rows} role="group" aria-label={label} data-testid={id}>{children}</div>; }

interface RowProps { title: ReactNode; hint?: ReactNode; start?: ReactNode; children?: ReactNode; onPress?: () => void; current?: boolean; id?: string }
// Una fila. Con onPress lleva a otro sitio y es un botón; children es lo que va a la derecha.
export function Row({ title, hint, start, children, onPress, current = false, id }: RowProps) {
  const inside = <>{start}<span className={styles.grow}><b>{title}</b>{hint && <small>{hint}</small>}</span>{children}</>, name = join(styles.row, current && styles.current);
  return onPress ? <Button className={name} onPress={onPress} data-testid={id} {...current && { 'aria-current': true }}>{inside}{!children && <Icon name="forward" />}</Button> : <div className={name} data-testid={id}>{inside}</div>;
}

// Algo que no hace falta ver siempre. Empieza cerrado.
export function Fold({ title, children, id, onOpen }: { title: string; children: ReactNode; id?: string; onOpen?: (open: boolean) => void }) {
  return <Disclosure className={join(styles.fold)} {...onOpen && { onExpandedChange: onOpen }} data-testid={id}>
    <Heading level={3} className={join(styles.summary)}><Button slot="trigger" className={join(styles.row)}><span className={styles.grow}><b>{title}</b></span><Icon name="open" /></Button></Heading>
    <DisclosurePanel><div className={styles.panel}>{children}</div></DisclosurePanel>
  </Disclosure>;
}
