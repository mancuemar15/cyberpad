import type { ReactNode } from 'react';
import { Input, Label, TextArea, TextField } from 'react-aria-components';
import { join } from '../vars.ts';
import styles from './forms.module.css';

interface FieldProps {
  label: string; value: string; onChange: (x: string) => void; onDone?: () => void;   // onDone: al salir del campo
  type?: 'text' | 'email' | 'password'; complete?: string; numeric?: boolean; required?: boolean; id?: string;
  hideLabel?: boolean;                                     // el nombre ya se lee al lado: queda solo para el lector de pantalla
  code?: boolean;                                          // texto largo para pegar
}
export function Field({ label, value, onChange, onDone, type = 'text', complete = 'off', numeric = false, required = false, hideLabel = false, code = false, id }: FieldProps) {
  const name = join(styles.input, numeric && styles.number, code && styles.code), common = { className: name, 'data-testid': id, autoCapitalize: 'off', autoCorrect: 'off' };
  return <TextField className={join(styles.field)} value={value} onChange={onChange} {...onDone && { onBlur: onDone }} type={type} autoComplete={complete} isRequired={required} {...numeric && { inputMode: 'decimal' }} spellCheck="false" {...hideLabel && { 'aria-label': label }}>
    {!hideLabel && <Label>{label}</Label>}{code ? <TextArea {...common} /> : <Input {...common} />}
  </TextField>;
}

// Un botón con lo que pasó al pulsarlo, que el lector de pantalla anuncia.
export function Result({ children, id }: { children: ReactNode; id?: string }) { return <p className={styles.result} role="status" data-testid={id}>{children}</p>; }
