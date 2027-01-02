import { RoundButton } from '../Button/Button.tsx';
import { join } from '../vars.ts';
import styles from './Stepper.module.css';

interface StepperProps { label: string; value: string; unit?: string; onStep: (by: 1 | -1) => void; canUp?: boolean; canDown?: boolean; size?: 's' | 'l'; words?: boolean }   // l: para usar caminando. words: el valor es una palabra, no una cifra
// Cambiar un valor de paso en paso. label va en minúscula: sale en «Subir velocidad».
export function Stepper({ label, value, unit, onStep, canUp = true, canDown = true, size = 'l', words = false }: StepperProps) {
  const up = <RoundButton icon="more" label={`Subir ${label}`} size={size} onPress={() => { onStep(1); }} disabled={!canUp} />, down = <RoundButton icon="less" label={`Bajar ${label}`} size={size} onPress={() => { onStep(-1); }} disabled={!canDown} />;
  const number = <output className={styles.value}><b>{value}</b>{unit && <small>{unit}</small>}</output>;
  return <div className={join(styles.stepper, size === 's' && styles.small, words && styles.words)} role="group" aria-label={label}>{down}{number}{up}</div>;
}
