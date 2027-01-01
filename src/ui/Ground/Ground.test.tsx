import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Ground } from './Ground.tsx';

test('se inclina lo mismo que la cinta y se tiñe del esfuerzo', () => { render(<Ground inc={10} zone="hard">Fuerte</Ground>); const g = screen.getByText('Fuerte'); expect(g.style.getPropertyValue('--inc')).toBe('10'); expect(g.getAttribute('data-zone')).toBe('hard'); });
test('en pausa o sin conexión no se inclina: no se sabe cómo está', () => { render(<Ground tone="danger" role="alert">Conexión perdida</Ground>); expect(screen.getByRole('alert').style.getPropertyValue('--inc')).toBe('0'); });
