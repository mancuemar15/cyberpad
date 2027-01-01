import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import type { Leg } from '../../domain/workout.ts';
import { Columns } from './Columns.tsx';
import { Legend, Profile } from './Profile.tsx';
import { Ridge } from './Ridge.tsx';

const T: Leg[] = [[3, 3, 0], [4, 4, 10]];
test('el perfil lleva un tramo por barra, con su zona, y se describe con palabras', () => { const { container } = render(<Profile legs={T} label="Perfil de la sesión" />); expect(screen.getByRole('img', { name: 'Perfil de la sesión' })).toBeTruthy(); expect([...container.querySelectorAll('[data-zone]')].map(x => x.getAttribute('data-zone'))).toEqual(['easy', 'hard']); });
test('la leyenda nombra solo las zonas que hay', () => { render(<Legend zones={{ easy: 3, mid: 0, hard: 4 }} rest={12} />); expect(screen.getByText('Suave, 3 min')).toBeTruthy(); expect(screen.queryByText(/Medio/)).toBeNull(); expect(screen.getByText('Sin sesión, 12 min')).toBeTruthy(); });
test('las columnas dicen su valor encima y una tabla los repite para el lector de pantalla', () => { render(<Columns label="Pasos por día" list={[{ name: 'L', long: 'lunes', value: 1200, text: '1.200', parts: [{ value: 1200 }] }, { name: 'M', long: 'martes', value: 0, text: '0', parts: [] }]} />); expect(screen.getByRole('row', { name: 'lunes 1.200' })).toBeTruthy(); expect(screen.getByRole('row', { name: 'martes 0' })).toBeTruthy(); });
test('sin datos, las columnas no dividen entre cero', () => { const { container } = render(<Columns label="x" list={[{ name: 'L', long: 'lunes', value: 0, text: '0', parts: [{ value: 0 }] }]} />); expect(container.innerHTML).not.toMatch(/NaN|Infinity/); });
test('el perfil de la ruta apaga lo que no es la etapa', () => { const { container } = render(<Ridge route={{ km: 2, up: 50, k: [[1, 1], [1, 10]], alt: [0, 10, 110] }} from={1} to={2} label="Perfil" />); expect([...container.querySelectorAll('path')].map(x => x.getAttribute('data-zone'))).toEqual([null, 'hard']); });
test('las columnas pueden llevar una línea de objetivo, a la altura de su valor', () => {
  const list = [{ name: 'L', long: 'lunes', value: 5000, text: '5,0', parts: [{ value: 5000 }] }], { container, rerender } = render(<Columns label="x" list={list} floor={10000} mark={10000} />), line = () => container.querySelector<HTMLElement>('[data-mark]');
  expect(line()?.style.getPropertyValue('--h')).toBe('84.0%'); expect(container.querySelector<HTMLElement>('i')?.style.getPropertyValue('--h')).toBe('42.0%'); rerender(<Columns label="x" list={list} />); expect(line()).toBeNull();
});
