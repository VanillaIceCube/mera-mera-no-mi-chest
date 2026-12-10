import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from './HomePage';
import { renderWithProviders } from '../../test-helpers/utils';
import { listFeeders, dispenseDemoSnack } from '../../services/feeders/feederClient';

vi.mock('../../services/feeders/feederClient', () => ({
  listFeeders: vi.fn(),
  dispenseDemoSnack: vi.fn(),
}));

test('dispenses one snack to the selected feeder and keeps the other unit independent', async () => {
  const user = userEvent.setup();
  const kitchen = { id: 1, name: 'Kitchen', last_demo_snack: null };
  const porch = { id: 2, name: 'Porch', last_demo_snack: null };
  listFeeders.mockResolvedValue([kitchen, porch]);
  let finish;
  dispenseDemoSnack.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  renderWithProviders(<HomePage />);
  await user.click(await screen.findByRole('radio', { name: 'Porch' }));
  await user.dblClick(screen.getByRole('button', { name: 'Dispense snack' }));
  expect(dispenseDemoSnack).toHaveBeenCalledTimes(1);
  expect(dispenseDemoSnack).toHaveBeenCalledWith(2);
  expect(screen.getByRole('radio', { name: 'Kitchen' })).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('Snack in progress…');
  expect(screen.getByRole('status')).not.toHaveTextContent(/demo/i);
  await act(async () => finish({ ...porch, last_demo_snack: new Date().toISOString() }));
  expect(await screen.findByText(/Last snack/)).toBeVisible();
  await user.click(screen.getByRole('radio', { name: 'Kitchen' }));
  expect(screen.getByRole('status')).toHaveTextContent('No snacks yet');
});

test('opens the feeder drawer when a new account has no units', async () => {
  listFeeders.mockResolvedValue([]);
  const open = vi.fn();
  renderWithProviders(<HomePage onOpenDrawer={open} />);
  await userEvent.click(await screen.findByRole('button', { name: 'Open feeder drawer' }));
  expect(open).toHaveBeenCalledOnce();
});
