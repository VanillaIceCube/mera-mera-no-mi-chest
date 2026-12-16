import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from './HomePage';
import { renderWithProviders } from '../../test-helpers/utils';
import {
  listFeeders,
  pairFeeder,
  saveFeeder,
  deleteFeeder,
  sendCommand,
} from '../../services/feeders/feederClient';

vi.mock('../../services/feeders/feederClient', () => ({
  listFeeders: vi.fn(),
  pairFeeder: vi.fn(),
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
  expect(await screen.findByRole('alert')).toHaveTextContent('Feeder created.');
  expect(screen.queryByRole('button', { name: 'Set up your feeder' })).not.toBeInTheDocument();
  expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  await user.click(await button('Pair feeder'));
  expect(screen.getByRole('dialog')).toBeVisible();
});

test('saving a token returns to the dashboard and an LED receipt leaves snack history alone', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([{ ...kitchen, paired: false }]);
  renderWithProviders(<HomePage />);
  await user.click(await button('Pair feeder'));
  const token = screen.getByLabelText('Feeder Token').value;
  await user.click(await button('Save token'));
  expect(pairFeeder).toHaveBeenCalledWith(1, token, false);
  expect(await screen.findByRole('alert')).toHaveTextContent('Feeder token saved.');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByText('Untested')).toBeVisible();
  expect(screen.getByText('secrets.h')).toBeVisible();
  expect(sendCommand).not.toHaveBeenCalled();
  const dispense = await button('Dispense snack');
  const activeColor = getComputedStyle(dispense).color;
  const blink = Promise.withResolvers();
  sendCommand.mockReturnValueOnce(blink.promise);
  await user.dblClick(await button('Test LED'));
  expect(sendCommand).toHaveBeenCalledExactlyOnceWith(1, 'blink', expect.any(AbortSignal));
  expect(await button('Dispense snack')).toBeDisabled();
  expect(getComputedStyle(dispense).color).not.toBe(activeColor);
  expect(screen.queryByText('Verified')).not.toBeInTheDocument();
  await act(async () => blink.resolve({ status: 'acknowledged' }));
  expect(await screen.findByText('Verified')).toBeVisible();
  expect(screen.getByText('None yet')).toBeVisible();
  await user.click(await button('Manage pairing'));
  await user.click(await button('Generate'));
  await user.click(await button('Replace token'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Feeder token replaced.');
  expect(await screen.findByText('Untested')).toBeVisible();
});

test('an LED timeout allows a retry without claiming a connection', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([kitchen]);
  sendCommand.mockRejectedValueOnce(new DOMException('No reply from the Nano.', 'TimeoutError'));
  renderWithProviders(<HomePage />);
  await user.click(await button('Test LED'));
  const alert = await screen.findByRole('alert');
  expect(screen.getByRole('region', { name: 'Nano connection' })).toContainElement(alert);
  expect(alert).toHaveTextContent('LED test timed out.');
  expect(alert).not.toHaveTextContent('Check power and Wi-Fi.');
  expect(screen.getByText('No reply')).toBeVisible();

  sendCommand.mockResolvedValueOnce({ status: 'acknowledged' });
  await user.click(await button('Retry LED test'));
  expect(await screen.findByText('Verified')).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(sendCommand).toHaveBeenLastCalledWith(1, 'blink', expect.any(AbortSignal));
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
  await user.click(await button('Save name'));
  expect(saveFeeder).toHaveBeenCalledExactlyOnceWith({ id: 1, name: 'Porch' });
  expect(await screen.findByRole('alert')).toHaveTextContent('Feeder renamed.');
  await user.click(await button('Edit Porch'));
  await user.click(await button('Delete feeder'));
  expect(deleteFeeder).not.toHaveBeenCalled();
  await user.click(await button('Delete feeder'));
  expect(deleteFeeder).toHaveBeenCalledExactlyOnceWith(1);
  expect(await screen.findByRole('alert')).toHaveTextContent('Feeder deleted.');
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
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await act(async () => snack.resolve({ last_snack_at: new Date().toISOString() }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Snack request confirmed.');
  const time = screen.getByText('Last confirmed request').nextElementSibling.textContent;
  expect(time).not.toBe('None yet');
  sendCommand.mockRejectedValueOnce(new DOMException('No reply from the Nano.', 'TimeoutError'));
  await user.click(await button('Dispense snack'));
  const alert = await screen.findByRole('alert');
  expect(screen.getByRole('region', { name: 'Nano connection' })).toContainElement(alert);
  expect(alert).toHaveTextContent('Snack request timed out.');
  expect(alert).toHaveTextContent('Check the bowl before sending another snack.');
  expect(screen.getByText('No reply')).toBeVisible();
  expect(screen.getByText(time)).toBeVisible();

  sendCommand.mockResolvedValueOnce({ status: 'acknowledged' });
  await user.click(await button('Test LED'));
  expect(await screen.findByText('Verified')).toBeVisible();
  expect(sendCommand).toHaveBeenLastCalledWith(1, 'blink', expect.any(AbortSignal));
  expect(screen.getByText(time)).toBeVisible();
});

test('keeps server errors distinct from a Nano timeout', async () => {
  const user = userEvent.setup();
  listFeeders.mockResolvedValue([kitchen]);
  sendCommand.mockRejectedValueOnce(new Error('A command is already pending.'));
  renderWithProviders(<HomePage />);
  await user.click(await button('Test LED'));
  expect(await screen.findByRole('alert')).toHaveTextContent('A command is already pending.');
  expect(screen.queryByText('No reply')).not.toBeInTheDocument();
});

test('loads the dashboard again after a failed request', async () => {
  const user = userEvent.setup();
  listFeeders.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce([kitchen]);
  renderWithProviders(<HomePage />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading your feeder…');
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your feeder.');
  await user.click(await button('Try again'));
  expect(await button('Edit Kitchen')).toBeVisible();
});
