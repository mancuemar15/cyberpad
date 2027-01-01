import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Switch } from './Switch.tsx';

test('se pulsa en toda la fila y dice su estado', async () => { const change = vi.fn(); render(<Switch label="Voz al entrenar" hint="Avisa antes de cada cambio" on={false} onChange={change} />); const s = screen.getByRole('switch', { name: /Voz al entrenar/ }); expect((s as HTMLInputElement).checked).toBe(false); await userEvent.click(screen.getByText('Voz al entrenar')); expect(change).toHaveBeenCalledExactlyOnceWith(true); });
