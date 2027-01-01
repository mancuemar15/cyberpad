import type { ReactNode } from 'react';
import type { Zone } from '../../domain/effort.ts';
import { join, vars } from '../vars.ts';
import styles from './Ground.module.css';

// El suelo: la parte baja del entreno es el terreno, con la inclinación real de la cinta y el color del esfuerzo. Su caja mide siempre lo
// mismo, con sitio para la cuesta máxima, así que nada se mueve al cambiar: docs/adr/0011.
// tone: effort, caminando. ink, aviso de cambio. raised, en pausa o parada. danger, conexión perdida. Los dos últimos van en llano.
// flat: el contenido ocupa la caja entera, también el sitio de la cuesta.
interface GroundProps { children: ReactNode; inc?: number; zone?: Zone; tone?: 'effort' | 'ink' | 'raised' | 'danger'; role?: 'alert' | 'status'; flat?: boolean }
export function Ground({ children, inc = 0, zone, tone = 'effort', role, flat = false }: GroundProps) {
  return <section className={join(styles.ground, styles[tone], flat && styles.flat)} data-zone={zone} role={role} data-testid="suelo" style={vars({ '--inc': inc })}>{children}</section>;
}
