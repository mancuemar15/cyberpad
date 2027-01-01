import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Stepper } from './Stepper.tsx';

test('sube y baja de uno en uno, y se para en los topes', async () => {
  const step = vi.fn(); render(<Stepper label="velocidad" value="6,0" unit="km/h" onStep={step} canUp={false} />);
  await userEvent.click(screen.getByRole('button', { name: 'Bajar velocidad' })); expect(step).toHaveBeenCalledExactlyOnceWith(-1); await userEvent.click(screen.getByRole('button', { name: 'Subir velocidad' })); expect(step).toHaveBeenCalledOnce();
});
