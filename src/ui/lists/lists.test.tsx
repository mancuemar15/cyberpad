import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Fold, Row, Rows } from './Rows.tsx';
import { Facts } from './Facts.tsx';

test('una fila que lleva a otro sitio es un botón; si no, no', async () => { const go = vi.fn(); render(<Rows label="Datos"><Row title="Peso">74 kg</Row><Row title="Ficha" onPress={go} /></Rows>); expect(screen.getAllByRole('button')).toHaveLength(1); await userEvent.click(screen.getByRole('button', { name: /Ficha/ })); expect(go).toHaveBeenCalledOnce(); });
test('un plegable empieza cerrado y enseña su contenido al tocarlo', async () => { render(<Fold title="Seguridad"><p>Ten el mando a mano.</p></Fold>); const b = screen.getByRole('button', { name: 'Seguridad' }); expect(b.getAttribute('aria-expanded')).toBe('false'); await userEvent.click(b); expect(b.getAttribute('aria-expanded')).toBe('true'); expect(screen.getByText('Ten el mando a mano.')).toBeTruthy(); });
test('cada dato va con su nombre', () => { render(<Facts items={[['pasos', '2.043'], ['km', '1,2']]} />); expect(screen.getAllByRole('definition').map(x => x.textContent)).toEqual(['2.043', '1,2']); });
