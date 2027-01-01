import { join } from '../vars.ts';
import styles from './Figure.module.css';

// Una cifra con su nombre debajo. xl y l ocupan lo que les deja la pantalla de entreno; m es fija. old: dato viejo, en gris.
export function Figure({ value, label, size = 'm', old = false, id }: { value: string; label: string; size?: 'xl' | 'l' | 'm'; old?: boolean; id?: string }) {
  return <p className={join(styles.figure, styles[size], old && styles.old)} data-testid={id}><b>{value}</b>{label}</p>;
}
