import { Button } from 'react-aria-components';
import { Icon } from '../Icon/Icon.tsx';
import { join } from '../vars.ts';
import styles from './StopButton.module.css';

const TEXT = {
  ready: { title: 'Parar', hint: '', short: '' },
  stopping: { title: 'Parando', hint: 'Toca para insistir', short: 'Toca otra vez' },
  far: { title: 'Parar', hint: 'No llega a la cinta. Usa el mando.', short: 'Usa el mando' },
} as const;
export type StopState = keyof typeof TEXT;

// Siempre visible y sin confirmación. Actúa al apoyar el dedo, para que funcione aunque resbale: docs/adr/0011.
// Nunca se desactiva: sin conexión avisa de que no llega. side: fuera del entreno, al lado de otro botón.
export function StopButton({ state, onStop, side = false }: { state: StopState; onStop: () => void; side?: boolean }) {
  const { title, ...say } = TEXT[state], hint = side ? say.short : say.hint;
  return <Button className={join(styles.stop, state === 'far' && styles.far, side && styles.side)} onPressStart={onStop} data-testid="parar">
    <Icon name={state === 'far' ? 'noBelt' : 'stop'} size="l" filled={state !== 'far'} /><span>{title}{hint && <small>{hint}</small>}</span>
  </Button>;
}
