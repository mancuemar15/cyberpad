import { ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { join } from '../vars.ts';
import styles from './Segmented.module.css';

export interface Option<T extends string | number> { id: T; label: string }
// Elegir una entre pocas, todas a la vista. Con más de cinco, mejor una lista.
export function Segmented<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly Option<T>[]; value: T; onChange: (x: T) => void }) {
  return <ToggleButtonGroup className={join(styles.group)} aria-label={label} selectionMode="single" disallowEmptySelection selectedKeys={[value]} onSelectionChange={keys => { for (const k of keys) { const o = options.find(x => x.id === k); if (o && o.id !== value) onChange(o.id); } }}>
    {options.map(o => <ToggleButton key={o.id} id={o.id} className={join(styles.option)}>{o.label}</ToggleButton>)}
  </ToggleButtonGroup>;
}
