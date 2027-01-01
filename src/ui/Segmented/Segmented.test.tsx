import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Segmented } from './Segmented.tsx';

const OPTIONS = [{ id: 20, label: '20' }, { id: 30, label: '30' }] as const;
test('siempre hay una opción elegida, y solo una', async () => {
  const change = vi.fn(); render(<Segmented label="Minutos" options={OPTIONS} value={30} onChange={change} />);
  expect(screen.getByRole('radiogroup', { name: 'Minutos' })).toBeTruthy(); expect(screen.getAllByRole('radio').map(x => x.getAttribute('aria-checked'))).toEqual(['false', 'true']);
  await userEvent.click(screen.getByRole('radio', { name: '30' })); expect(change).not.toHaveBeenCalled(); await userEvent.click(screen.getByRole('radio', { name: '20' })); expect(change).toHaveBeenCalledExactlyOnceWith(20);
});
