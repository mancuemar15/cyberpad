import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';
import { join } from '../vars.ts';
import styles from './Scrubber.module.css';

// Recorrer algo arrastrando, por ejemplo los minutos de una sesión.
export function Scrubber({ label, value, max, onChange, id }: { label: string; value: number; max: number; onChange: (x: number) => void; id?: string }) {
  return <Slider className={join(styles.slider)} aria-label={label} value={value} minValue={0} maxValue={max} step={.1} onChange={x => { onChange(x); }} data-testid={id}><SliderTrack className={join(styles.track)}><SliderThumb className={join(styles.thumb)} /></SliderTrack></Slider>;
}
