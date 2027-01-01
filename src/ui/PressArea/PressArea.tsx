import type { ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { join } from '../vars.ts';
import styles from './PressArea.module.css';

// Un bloque entero que se pulsa, sin aspecto de botón: una tarjeta, una ruta.
export function PressArea({ children, onPress }: { children: ReactNode; onPress: () => void }) { return <Button className={join(styles.area)} onPress={onPress}>{children}</Button>; }
