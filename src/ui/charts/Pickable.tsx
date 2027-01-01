import type { PointerEvent, ReactNode } from 'react';
import { useRef } from 'react';
import type { Told } from '../../domain/describe.ts';
import styles from './Pickable.module.css';

interface PickableProps {
  label: string; count: number; children: ReactNode;       // la gráfica; cada pieza lleva data-i
  picked: number | null; onPick: (i: number | null) => void;
  say: string;                                             // lo elegido, con palabras, para el lector de pantalla
}
const SLIDE = 6;                                           // px a partir de los que es deslizar y no tocar

// Una gráfica que se toca. Las piezas pueden ser más finas que un dedo, así que vale cualquier altura y se puede deslizar por encima. Tocar
// la misma otra vez la suelta. Desplazar la página en vertical no elige nada. Con teclado o lector de pantalla es un deslizador.
export function Pickable({ label, count, children, picked, onPick, say }: PickableProps) {
  const start = useRef<{ x: number; slid: boolean } | null>(null);
  const at = (e: PointerEvent<HTMLDivElement>) => { let i = 0; for (const x of e.currentTarget.querySelectorAll('[data-i]')) if (x.getBoundingClientRect().left <= e.clientX) i = Number(x.getAttribute('data-i')); return i; };
  return <div className={styles.area} data-testid="elegible"
    onPointerDown={e => { if (e.button) return; start.current = { x: e.clientX, slid: false }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
    onPointerMove={e => { const s = start.current; if (!s || !s.slid && Math.abs(e.clientX - s.x) < SLIDE) return; s.slid = true; const i = at(e); if (i !== picked) onPick(i); }}
    onPointerUp={e => { const s = start.current; start.current = null; if (!s || s.slid) return; const i = at(e); onPick(i === picked ? null : i); }}
    onPointerCancel={() => { start.current = null; }}>
    {children}
    <input className={styles.input} type="range" aria-label={label} aria-valuetext={say} min={0} max={count} value={picked === null ? 0 : picked + 1} onChange={e => { const n = Number(e.target.value); onPick(n ? n - 1 : null); }} />
  </div>;
}

// Lo que lleva la pieza elegida. Ocupa siempre lo mismo: sin nada elegido, explica qué hacer. tall: cuando el texto puede ir en dos líneas.
export function Detail({ picked, hint, tall = false }: { picked?: Told | null; hint: string; tall?: boolean }) {
  return <p className={tall ? styles.tall : styles.detail} data-testid="ajustes-tramo">{picked ? <><b>{picked.title}</b><span>{picked.text}</span></> : <span>{hint}</span>}</p>;
}
