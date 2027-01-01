import type { ReactNode } from 'react';
import { Button as Aria } from 'react-aria-components';
import type { IconName } from '../Icon/Icon.tsx';
import { Icon } from '../Icon/Icon.tsx';
import { join } from '../vars.ts';
import styles from './Button.module.css';

interface ButtonProps {
  children: ReactNode; onPress?: () => void; icon?: IconName; submit?: boolean; id?: string;
  // main: la acción de la pantalla, una como mucho. line: las demás. quiet: texto que se pulsa. walk: las del entreno, más altas.
  kind?: 'main' | 'line' | 'quiet' | 'walk';
  busy?: boolean; disabled?: boolean;                      // busy: está en ello y no admite otra pulsación
}
export function Button({ children, onPress = () => {}, icon, submit = false, kind = 'line', busy = false, disabled = false, id }: ButtonProps) {
  return <Aria className={join(styles.button, styles[kind])} type={submit ? 'submit' : 'button'} onPress={onPress} isDisabled={busy || disabled} aria-busy={busy || undefined} data-testid={id}>{icon && <Icon name={icon} />}<span>{children}</span></Aria>;
}

// Solo icono. label es su nombre para quien no lo ve.
export function RoundButton({ icon, label, onPress, size = 'l', disabled = false }: { icon: IconName; label: string; onPress: () => void; size?: 's' | 'l'; disabled?: boolean }) {
  return <Aria className={join(styles.round, size === 's' && styles.small)} aria-label={label} onPress={onPress} isDisabled={disabled}><Icon name={icon} /></Aria>;
}
