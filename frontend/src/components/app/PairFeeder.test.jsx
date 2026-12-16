import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { pairFeeder } from '../../services/feeders/feederClient';
import { renderWithProviders } from '../../test-helpers/utils';
import PairFeeder from './PairFeeder';

vi.mock('../../services/feeders/feederClient', () => ({ pairFeeder: vi.fn() }));
const feeder = { id: 7, name: 'Kitchen', paired: false };
const button = (name) => screen.getByRole('button', { name });

test('generates a token silently and copies the ID and token separately', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  renderWithProviders(<PairFeeder feeder={feeder} onPaired={saved} onClose={vi.fn()} />);
  const input = screen.getByLabelText('Feeder Token');
  expect(screen.queryByText(/disconnects the Nano/)).not.toBeInTheDocument();
  expect(screen.getByRole('dialog')).toHaveTextContent(
    'Copy the feeder ID and token into secrets.h',
  );
  const initial = input.value;
  expect(initial).toMatch(/^[a-f0-9]{32}$/);
  expect(input).toHaveAttribute('type', 'password');
  await user.click(button('Copy feeder ID'));
  expect(await navigator.clipboard.readText()).toBe('7');
  expect(await screen.findByRole('alert')).toHaveTextContent('Feeder ID copied.');
  await user.click(button('Generate'));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(input).toHaveAttribute('type', 'text');
  expect(input.value).not.toBe(initial);
  expect(input.value).toMatch(/^[a-f0-9]{32}$/);
  await user.click(button('Hide token'));
  await user.click(button('Copy token'));
  expect(await navigator.clipboard.readText()).toBe(input.value);
  expect(await screen.findByRole('alert')).toHaveTextContent('Token copied.');
  await user.click(button('Save token'));
  expect(pairFeeder).toHaveBeenCalledExactlyOnceWith(7, input.value, false);
  expect(saved).toHaveBeenCalledOnce();
});

test('shows manual copy instructions and selects the token if the clipboard is unavailable', async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Copy blocked'));
  renderWithProviders(<PairFeeder feeder={feeder} onPaired={vi.fn()} onClose={vi.fn()} />);
  const input = screen.getByLabelText('Feeder Token');
  await user.click(button('Copy feeder ID'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Copy the feeder ID manually.');
  expect(input).toHaveAttribute('type', 'password');
  await user.click(button('Copy token'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Copy the token manually.');
  expect(input).toHaveAttribute('type', 'text');
  expect(input.selectionStart).toBe(0);
  expect(input.selectionEnd).toBe(input.value.length);
});

test('asks for a new token before replacing a pairing and allows a correction', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  renderWithProviders(
    <PairFeeder feeder={{ ...feeder, paired: true }} onPaired={saved} onClose={vi.fn()} />,
  );
  const dialog = screen.getByRole('dialog', { name: 'Manage pairing' });
  expect(dialog).toHaveAccessibleDescription(
    'Replacing the token disconnects the Nano until you upload the updated sketch.',
  );
  expect(dialog).toHaveTextContent('Copy the new token into secrets.h first.');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  const input = screen.getByLabelText('Feeder Token');
  expect(input).toHaveValue('');
  expect(button('Replace token')).toBeDisabled();
  await user.type(input, 'kitchen test secret');
  pairFeeder.mockRejectedValueOnce(new Error('Try another token.'));
  await user.click(button('Replace token'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Try another token.');
  expect(button('Retry')).toBeEnabled();
  expect(saved).not.toHaveBeenCalled();
  await user.type(input, '2');
  await user.click(button('Replace token'));
  expect(pairFeeder).toHaveBeenLastCalledWith(7, 'kitchen test secret2', true);
  expect(saved).toHaveBeenCalledOnce();
});

test('keeps the first pairing token in place for a retry', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  pairFeeder.mockRejectedValueOnce(new Error('Couldn’t pair your feeder.')).mockResolvedValueOnce();
  renderWithProviders(<PairFeeder feeder={feeder} onPaired={saved} onClose={vi.fn()} />);
  const input = screen.getByLabelText('Feeder Token');
  const token = input.value;
  await user.click(button('Save token'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t pair your feeder.');
  expect(input).toHaveValue(token);
  expect(screen.queryByRole('button', { name: 'Save token' })).not.toBeInTheDocument();
  await user.click(button('Retry'));
  expect(pairFeeder).toHaveBeenLastCalledWith(7, token, false);
  expect(saved).toHaveBeenCalledOnce();
});
