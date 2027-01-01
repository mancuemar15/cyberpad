import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Detail, Pickable } from './Pickable.tsx';
import { Profile } from './Profile.tsx';

// Cuatro barras de 100 px, una al lado de otra.
beforeEach(() => { vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { const i = Number(this.getAttribute('data-i') ?? 0); return new DOMRect(i * 100, 0, 100, 50); }); });
const pick = vi.fn();
function Chart() { const [i, set] = useState<number | null>(null); return <Pickable label="Tramos" count={4} picked={i} say={i === null ? 'Ninguno' : `Tramo ${i + 1}`} onPick={x => { pick(x); set(x); }}><Profile legs={[[1, 3, 0], [1, 4, 5], [1, 4, 10], [1, 3, 0]]} picked={i} /></Pickable>; }
const shown = () => { pick.mockClear(); const { container } = render(<Chart />); const area = container.firstElementChild!; const at = (type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel', x: number) => { fireEvent[type](area, { clientX: x, button: 0, pointerId: 1 }); }; return { at, tap: (x: number) => { at('pointerDown', x); at('pointerUp', x); }, lit: () => [...container.querySelectorAll('[data-picked]')].map(e => e.getAttribute('data-i')) }; };

describe('tocar una gráfica', () => {
  test('elige la barra que se toca, la resalta, y al repetir la suelta', () => { const c = shown(); c.tap(250); expect(pick).toHaveBeenLastCalledWith(2); expect(c.lit()).toEqual(['2']); c.tap(250); expect(pick).toHaveBeenLastCalledWith(null); expect(c.lit()).toEqual([]); });
  test('deslizando se recorren', () => { const c = shown(); c.at('pointerDown', 50); c.at('pointerMove', 150); c.at('pointerMove', 350); c.at('pointerUp', 350); expect(pick.mock.calls.map(x => x[0] as number)).toEqual([1, 3]); expect(c.lit()).toEqual(['3']); });
  test('pasar por encima al desplazar la página no elige nada', () => { const c = shown(); c.at('pointerDown', 50); c.at('pointerCancel', 50); c.at('pointerMove', 250); expect(pick).not.toHaveBeenCalled(); });
  test('fuera por los lados, la primera o la última', () => { const c = shown(); c.tap(-20); expect(pick).toHaveBeenLastCalledWith(0); c.tap(999); expect(pick).toHaveBeenLastCalledWith(3); });
  test('también con el teclado y el lector de pantalla', async () => { shown(); const s = screen.getByRole('slider', { name: 'Tramos' }); expect(s.getAttribute('aria-valuetext')).toBe('Ninguno'); fireEvent.change(s, { target: { value: '2' } }); expect(pick).toHaveBeenLastCalledWith(1); expect(s.getAttribute('aria-valuetext')).toBe('Tramo 2'); fireEvent.change(s, { target: { value: '0' } }); expect(pick).toHaveBeenLastCalledWith(null); await userEvent.tab(); expect(document.activeElement).toBe(s); });
});
const told = { title: '4,0 km/h y 10 %', text: 'Tramo 3' }, detail = (picked: number | null, onPick = vi.fn()) => { const r = render(<Detail hint="Toca una barra" name="Tramo" count={4} picked={picked} told={picked === null ? null : told} onPick={onPick} />); return { ...r, onPick, back: screen.getByRole<HTMLButtonElement>('button', { name: 'Tramo anterior' }), next: screen.getByRole<HTMLButtonElement>('button', { name: 'Tramo siguiente' }) }; };
test('sin nada elegido, el hueco explica qué hacer y se puede empezar por el primero', async () => { const d = detail(null); expect(screen.getByText('Toca una barra')).toBeTruthy(); expect(d.back.disabled).toBe(true); await userEvent.click(d.next); expect(d.onPick).toHaveBeenCalledWith(0); });
test('los botones pasan al de al lado, y se paran en los extremos', async () => { const d = detail(2); expect(screen.getByText('Tramo 3')).toBeTruthy(); expect(screen.queryByText('Toca una barra')).toBeNull(); await userEvent.click(d.back); await userEvent.click(d.next); expect(d.onPick.mock.calls).toEqual([[1], [3]]); d.unmount(); expect(detail(3).next.disabled).toBe(true); });
