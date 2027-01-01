import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { StopButton } from './StopButton.tsx';

const shown = (state: 'ready' | 'stopping' | 'far') => { const stop = vi.fn(), r = render(<StopButton state={state} onStop={stop} />); return { stop, button: screen.getByRole('button'), ...r }; };

test('para al apoyar el dedo, sin esperar a que se levante', async () => { const { stop, button } = shown('ready'); await userEvent.pointer({ keys: '[MouseLeft>]', target: button }); expect(stop).toHaveBeenCalledOnce(); await userEvent.pointer({ keys: '[/MouseLeft]', target: button }); expect(stop).toHaveBeenCalledOnce(); });
test('también con el teclado y con un lector de pantalla', async () => { const { stop, button } = shown('ready'); button.focus(); await userEvent.keyboard('{Enter}'); expect(stop).toHaveBeenCalledTimes(1); fireEvent.click(button); expect(stop).toHaveBeenCalledTimes(2); });
test('al lado de otro botón, el aviso es más corto para que quepa', () => { render(<StopButton state="far" side onStop={() => {}} />); expect(screen.getByRole('button').textContent).toBe('PararUsa el mando'); });
test('mientras para, se puede insistir', async () => { const { stop, button } = shown('stopping'); expect(button.textContent).toMatch(/Parando.*insistir/); await userEvent.click(button); expect(stop).toHaveBeenCalledOnce(); });
test('sin conexión sigue ahí y dice que no llega', async () => { const { stop, button } = shown('far'); expect(button.textContent).toMatch(/Parar.*No llega a la cinta/); expect((button as HTMLButtonElement).disabled).toBe(false); await userEvent.click(button); expect(stop).toHaveBeenCalledOnce(); });
