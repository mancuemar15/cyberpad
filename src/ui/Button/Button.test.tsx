import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Button, RoundButton } from './Button.tsx';

test('actúa al levantar el dedo, no al apoyarlo', async () => {
  const press = vi.fn(), user = userEvent.setup(); render(<Button onPress={press}>Empezar</Button>); const b = screen.getByRole('button', { name: 'Empezar' });
  await user.pointer({ keys: '[MouseLeft>]', target: b }); expect(press).not.toHaveBeenCalled(); await user.pointer({ keys: '[/MouseLeft]', target: b }); expect(press).toHaveBeenCalledOnce();
});
test('si el dedo se sale del botón, no hace nada', async () => {
  const press = vi.fn(), user = userEvent.setup(); render(<><Button onPress={press}>Empezar</Button><p>fuera</p></>);
  await user.pointer([{ keys: '[MouseLeft>]', target: screen.getByRole('button') }, { target: screen.getByText('fuera') }, { keys: '[/MouseLeft]', target: screen.getByText('fuera') }]); expect(press).not.toHaveBeenCalled();
});
test('funciona con el teclado', async () => { const press = vi.fn(), user = userEvent.setup(); render(<Button onPress={press}>Empezar</Button>); await user.tab(); await user.keyboard('{Enter}'); expect(press).toHaveBeenCalledOnce(); });
test('ocupado: lo dice y no se puede pulsar dos veces', async () => { const press = vi.fn(); render(<Button onPress={press} busy>Entrar</Button>); const b = screen.getByRole('button'); await userEvent.click(b); expect(press).not.toHaveBeenCalled(); expect((b as HTMLButtonElement).disabled).toBe(true); });
test('un botón sin texto siempre tiene nombre', () => { render(<RoundButton icon="more" label="Subir velocidad" onPress={() => {}} />); expect(screen.getByRole('button', { name: 'Subir velocidad' })).toBeTruthy(); });
