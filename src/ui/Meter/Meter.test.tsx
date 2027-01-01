import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Meter } from './Meter.tsx';

test('dice el nombre y cuánto lleva del total, y la barra no se sale', () => {
  const { container, rerender } = render(<Meter label="Pasos de hoy" value={6200} max={10000} figure="6.200" unit="de 10.000 pasos">Faltan 3.800</Meter>), bar = () => screen.getByRole('meter', { name: 'Pasos de hoy' }), part = () => container.querySelector<HTMLElement>('i')?.style.getPropertyValue('--part');
  expect(bar().getAttribute('aria-valuetext')).toBe('6.200 de 10.000 pasos'); expect(part()).toBe('62.0%');
  rerender(<Meter label="Pasos de hoy" value={14000} max={10000} figure="14.000" unit="de 10.000 pasos" />); expect(part()).toBe('100.0%');
});
test('la nota va fuera de la barra: dentro, el lector de pantalla no la leería', () => { render(<Meter label="Pasos" value={1} max={2} figure="1" unit="de 2">Falta 1</Meter>); expect(screen.getByRole('meter').contains(screen.getByText('Falta 1'))).toBe(false); });
