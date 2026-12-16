import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from './HomePage';
import { renderWithProviders } from '../../test-helpers/utils';
import {
  listFeeders,
  saveFeeder,
  deleteFeeder,
  sendCommand,
} from '../../services/feeders/feederClient';

vi.mock('../../services/feeders/feederClient', () => ({
  listFeeders: vi.fn(),
  saveFeeder: vi.fn(),
  deleteFeeder: vi.fn(),
  sendCommand: vi.fn(),
}));

const kitchen = { id: 1, name: 'Kitchen', paired: true, last_snack_at: null };
const button = (name) => screen.findByRole('button', { name });

test('shows setup only on request and lets the user cancel without saving', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([]);
  renderWithProviders(<HomePage />);
  const setup = await button('Set up your feeder');
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  await user.click(setup);
  expect(screen.getByRole('textbox', { name: /Feeder name/ })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Delete feeder' })).not.toBeInTheDocument();
  await user.click(await button('Cancel'));
  expect(await button('Set up your feeder')).toBeVisible();
  expect(saveFeeder).not.toHaveBeenCalled();
});

test('creates one feeder by name, then offers pairing instead of a second feeder', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([]);
  saveFeeder.mockResolvedValueOnce({ ...kitchen, paired: false });
  renderWithProviders(<HomePage />);
  await user.click(await button('Set up your feeder'));
  const input = screen.getByRole('textbox', { name: /Feeder name/ });
  expect(screen.getAllByRole('textbox')).toHaveLength(1);
  await user.type(input, '   ');
  await user.click(await button('Save feeder'));
  expect(saveFeeder).not.toHaveBeenCalled();
  await user.type(input, ' Kitchen ');
  await user.click(await button('Save feeder'));
  expect(saveFeeder).toHaveBeenCalledExactlyOnceWith({ id: undefined, name: 'Kitchen' });
  expect(await button('Dispense snack')).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Set up your feeder' })).not.toBeInTheDocument();
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  await user.click(await button('Pair feeder'));
  expect(screen.getByRole('dialog')).toBeVisible();
});

test('edits and deletes only after confirmation', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([kitchen]);
  saveFeeder.mockResolvedValueOnce({ ...kitchen, name: 'Porch' });
  renderWithProviders(<HomePage />);
  await user.click(await button('Edit Kitchen'));
  const input = screen.getByRole('textbox');
  await user.clear(input);
  await user.type(input, 'Porch');
  await user.click(await button('Save feeder'));
  expect(saveFeeder).toHaveBeenCalledExactlyOnceWith({ id: 1, name: 'Porch' });
  await user.click(await button('Edit Porch'));
  await user.click(await button('Delete feeder'));
  expect(deleteFeeder).not.toHaveBeenCalled();
  await user.click(await button('Delete feeder'));
  expect(deleteFeeder).toHaveBeenCalledExactlyOnceWith(1);
  expect(await button('Set up your feeder')).toBeVisible();
});

test('waits for a receipt before updating the time and preserves it on timeout', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([kitchen]);
  const snack = Promise.withResolvers();
  sendCommand.mockReturnValueOnce(snack.promise);
  renderWithProviders(<HomePage />);
  await user.dblClick(await button('Dispense snack'));
  expect(sendCommand).toHaveBeenCalledExactlyOnceWith(1, 'dispense', expect.any(AbortSignal));
  expect(await button('Waiting for Nano…')).toBeDisabled();
  expect(screen.getByText('None yet')).toBeVisible();
  await act(async () => snack.resolve({ last_snack_at: new Date().toISOString() }));
  expect(await screen.findByText('Nano confirmed the request.')).toBeVisible();
  const time = screen.getByText('Last confirmed request').nextElementSibling.textContent;
  expect(time).not.toBe('None yet');
  sendCommand.mockRejectedValueOnce(new Error('No reply in 15 seconds.'));
  await user.click(await button('Dispense snack'));
  expect(await screen.findByRole('alert')).toHaveTextContent('No reply');
  expect(screen.getByText(time)).toBeVisible();
});
