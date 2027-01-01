import { useEffect, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { Icon } from '../Icon/Icon.tsx';
import { MISSED } from '../tap.ts';
import { join } from '../vars.ts';
import styles from './StopButton.module.css';

const TEXT = {
  ready: { title: 'Parar', hint: '', short: '' },
  stopping: { title: 'Parando', hint: 'Toca para insistir', short: 'Toca otra vez' },
  far: { title: 'Parar', hint: 'No llega a la cinta. Usa el mando.', short: 'Usa el mando' },
} as const;
export type StopState = keyof typeof TEXT;

const MISS = { hint: 'No ha parado. Da un toque corto.', short: 'Toque corto' }, SAY = 3000;

// Siempre visible y sin confirmación. Como todo, cuenta el toque corto; si no ha contado, lo dice aquí mismo: docs/adr/0016.
// Nunca se desactiva: sin conexión avisa de que no llega. side: fuera del entreno, al lado de otro botón.
export function StopButton({ state, onStop, side = false }: { state: StopState; onStop: () => void; side?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null), [missed, miss] = useState(0), { title, ...text } = TEXT[state], say = missed ? MISS : text, hint = side ? say.short : say.hint;
  useEffect(() => { const b = ref.current, f = () => { miss(n => n + 1); }; b?.addEventListener(MISSED, f); return () => { b?.removeEventListener(MISSED, f); }; }, []);
  useEffect(() => { if (!missed) return; const t = setTimeout(() => { miss(0); }, SAY); return () => { clearTimeout(t); }; }, [missed]);
  return <Button ref={ref} className={join(styles.stop, state === 'far' && styles.far, side && styles.side)} onPress={() => { miss(0); onStop(); }} data-testid="parar">
    <Icon name={state === 'far' ? 'noBelt' : 'stop'} size="l" filled={state !== 'far'} /><span>{title}{hint && <small>{hint}</small>}</span>
  </Button>;
}
