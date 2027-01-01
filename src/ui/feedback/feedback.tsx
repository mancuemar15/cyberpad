import type { ReactNode } from 'react';
import { join, vars } from '../vars.ts';
import styles from './feedback.module.css';

// Algo que pasa y conviene saber. info: cómo va la conexión. alert: hay que hacer algo. danger: la cinta puede no estar bajo control.
export function Notice({ children, tone = 'info', action, id }: { children: ReactNode; tone?: 'info' | 'alert' | 'danger'; action?: ReactNode; id?: string }) {
  return <div className={join(styles.notice, styles[tone])} role={tone === 'info' ? 'status' : 'alert'} data-testid={id}><p>{children}</p>{action}</div>;
}

// Cuando aún no hay nada que enseñar: qué habrá y cómo conseguirlo.
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) { return <div className={styles.empty}><h2>{title}</h2><p>{children}</p>{action}</div>; }

// Cuenta atrás: se vacía de derecha a izquierda. left, de 0 a 1.
export function Countdown({ left }: { left: number }) { return <div className={styles.countdown} aria-hidden style={vars({ '--left': left })} />; }

// Solo para el lector de pantalla.
export function Announce({ children }: { children: string }) { return <p className={styles.hidden} role="status">{children}</p>; }
