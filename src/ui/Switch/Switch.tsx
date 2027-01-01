import { SwitchButton, SwitchField } from 'react-aria-components';
import { join } from '../vars.ts';
import styles from './Switch.module.css';

// Una fila entera que se enciende y se apaga. El cambio vale al momento: no hay botón de guardar.
export function Switch({ label, hint, on, onChange, id }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void; id?: string }) {
  return <SwitchField isSelected={on} onChange={onChange} data-testid={id}><SwitchButton className={join(styles.row)}>
    <span className={styles.text}><b>{label}</b>{hint && <small>{hint}</small>}</span><span className={styles.track} />
  </SwitchButton></SwitchField>;
}
