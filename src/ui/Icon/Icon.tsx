import { ArrowDown, ArrowUp, Bluetooth, BluetoothOff, ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, Footprints, Laptop, Minus, Mountain, Pause, Play, Plus, Settings, SkipForward, SlidersHorizontal, Square } from 'lucide-react';
import styles from './Icon.module.css';
import { join } from '../vars.ts';

// Cada icono se llama por lo que significa aquí. Son de Lucide (licencia ISC).
const ICONS = {
  today: Footprints, routes: Mountain, work: Laptop, data: ChartNoAxesColumn, settings: Settings,
  belt: Bluetooth, noBelt: BluetoothOff, stop: Square, pause: Pause, play: Play, tune: SlidersHorizontal, skip: SkipForward, done: Check,
  back: ChevronLeft, forward: ChevronRight, open: ChevronDown, less: Minus, more: Plus, up: ArrowUp, down: ArrowDown,
};
export type IconName = keyof typeof ICONS;

// Siempre decorativo: lo que significa lo dice el texto o el nombre del botón.
export function Icon({ name, size = 'm', filled = false }: { name: IconName; size?: 'm' | 'l'; filled?: boolean }) {
  const Shape = ICONS[name];
  return <Shape aria-hidden className={join(styles.icon, size === 'l' && styles.l, filled && styles.filled)} />;
}
