import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Meter } from './Meter.tsx';

test('dice el nombre y cuánto lleva del total, y la barra no se sale', () => {
  const { container, rerender } = render(<Meter label="Objetivo de hoy" value={6200} max={10000} text="6.200 de 10.000">Faltan 3.800</Meter>), bar = () => screen.getByRole('meter', { name: 'Objetivo de hoy' }), part = () => container.querySelector<HTMLElement>('i')?.style.getPropertyValue('--part');
  expect(bar().getAttribute('aria-valuetext')).toBe('6.200 de 10.000'); expect(part()).toBe('62.0%'); expect(screen.getByText('Faltan 3.800')).toBeTruthy();
  rerender(<Meter label="Objetivo de hoy" value={14000} max={10000} text="14.000 de 10.000" />); expect(part()).toBe('100.0%');
});
