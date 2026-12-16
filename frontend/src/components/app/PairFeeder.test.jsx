import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pairFeeder, sendCommand } from '../../services/feeders/feederClient';
import { renderWithProviders } from '../../test-helpers/utils';
import PairFeeder from './PairFeeder';

vi.mock('../../services/feeders/feederClient', () => ({
  pairFeeder: vi.fn(),
  sendCommand: vi.fn(),
}));
const feeder = { id: 7, name: 'Kitchen', paired: false };
const button = (name) => screen.getByRole('button', { name });

test('generates a credential, clears it after saving and tests the LED', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  renderWithProviders(<PairFeeder feeder={feeder} onPaired={saved} onClose={vi.fn()} />);
  await user.click(button('Generate'));
  const input = screen.getByLabelText('Feeder password');
  const password = input.value;
  expect(password).toMatch(/^[a-f0-9]{32}$/);
  await user.click(button('Copy'));
  expect(await navigator.clipboard.readText()).toBe(password);
  await user.click(button('Save password'));
  expect(pairFeeder).toHaveBeenCalledExactlyOnceWith(7, password, false);
  expect(saved).toHaveBeenCalledOnce();
  expect(input).not.toBeInTheDocument();
  await user.click(button('Test LED'));
  expect(sendCommand).toHaveBeenCalledExactlyOnceWith(7, 'blink', expect.any(AbortSignal));
  expect(await screen.findByText('Kitchen confirmed one blink.')).toBeVisible();
});

test('changing a password requires explicit confirmation and allows a correction', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  renderWithProviders(
    <PairFeeder feeder={{ ...feeder, paired: true }} onPaired={saved} onClose={vi.fn()} />,
  );
  expect(screen.queryByLabelText('Feeder password')).not.toBeInTheDocument();
  await user.click(button('Change password'));
  expect(pairFeeder).not.toHaveBeenCalled();
  const input = screen.getByLabelText('Feeder password');
  await user.type(input, 'kitchen test secret');
  pairFeeder.mockRejectedValueOnce(new Error('Try another password.'));
  await user.click(button('Change password'));
  expect(await screen.findByText('Try another password.')).toBeVisible();
  expect(saved).not.toHaveBeenCalled();
  await user.type(input, '2');
  await user.click(button('Change password'));
  expect(pairFeeder).toHaveBeenLastCalledWith(7, 'kitchen test secret2', true);
  expect(saved).toHaveBeenCalledOnce();
});
