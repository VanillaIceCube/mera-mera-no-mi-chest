import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  addFeeder,
  deleteFeeder,
  listFeeders,
  updateFeeder,
} from '../../services/feeders/feederClient';
import { renderWithProviders } from '../../test-helpers/utils';
import DrawerFeeders from './DrawerFeeders';

vi.mock('../../services/feeders/feederClient', () => ({
  addFeeder: vi.fn(),
  listFeeders: vi.fn(),
  deleteFeeder: vi.fn(),
  updateFeeder: vi.fn(),
}));

const units = [
  { id: 1, name: 'Kitchen', connection_url: '' },
  { id: 2, name: 'Porch', connection_url: 'http://porch.local' },
];
beforeEach(() => {
  vi.resetAllMocks();
  listFeeders.mockResolvedValue(units);
});

async function openForm() {
  const user = userEvent.setup();
  const onAdded = vi.fn();
  const { unmount } = renderWithProviders(<DrawerFeeders onAdded={onAdded} />);
  await user.click(screen.getByRole('button', { name: 'Add feeder' }));
  const form = within(screen.getByRole('dialog', { name: 'Add feeder' }));
  const input = form.getByRole('textbox', { name: /Feeder name/ });
  await user.type(form.getByRole('textbox', { name: /Feeder URL/ }), 'http://pantry.local');
  const save = screen.getByRole('button', { name: 'Save feeder' });
  return { user, input, save, onAdded, unmount };
}

test('trims the name and submits only once while the save is pending', async () => {
  const pending = Promise.withResolvers();
  addFeeder.mockReturnValueOnce(pending.promise);
  const { user, input, save, onAdded } = await openForm();
  await user.type(input, '  Pantry  ');
  await user.dblClick(save);
  expect(addFeeder).toHaveBeenCalledExactlyOnceWith('Pantry', 'http://pantry.local');
  expect(input).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(onAdded).not.toHaveBeenCalled();

  const feeder = { id: 7, name: 'Pantry', last_demo_snack: null };
  await act(async () => pending.resolve(feeder));
  expect(onAdded).toHaveBeenCalledExactlyOnceWith(feeder);
});

test('rejects whitespace and discards the draft when cancelled', async () => {
  const { user, input, save, onAdded } = await openForm();
  await user.type(input, '   ');
  await user.click(save);
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a feeder name.');
  await user.type(input, 'Garage');
  expect(input).not.toBeInvalid();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(input).not.toBeInTheDocument());
  await user.click(screen.getByRole('button', { name: 'Add feeder' }));
  expect(screen.getByRole('textbox', { name: /Feeder name/ })).toHaveValue('');
  expect(screen.getByRole('textbox', { name: /Feeder URL/ })).toHaveValue('');
  expect(addFeeder).not.toHaveBeenCalled();
  expect(onAdded).not.toHaveBeenCalled();
});

test('keeps the name after a rejected save and accepts a corrected name', async () => {
  const feeder = { id: 8, name: 'Back porch' };
  addFeeder.mockRejectedValueOnce(new Error('You already have a feeder with this name.'));
  addFeeder.mockResolvedValueOnce(feeder);
  const { user, input, save, onAdded } = await openForm();
  await user.type(input, 'Kitchen');
  await user.click(save);
  expect(screen.getByRole('alert')).toHaveTextContent('You already have a feeder with this name.');
  expect(input).toHaveValue('Kitchen');
  expect(onAdded).not.toHaveBeenCalled();
  await user.clear(input);
  await user.type(input, 'Back porch{Enter}');
  expect(onAdded).toHaveBeenCalledExactlyOnceWith(feeder);
});

test('ignores a save that finishes after the drawer unmounts', async () => {
  const pending = Promise.withResolvers();
  addFeeder.mockReturnValueOnce(pending.promise);
  const { user, input, save, onAdded, unmount } = await openForm();
  await user.type(input, 'Pantry');
  await user.click(save);
  unmount();
  await act(async () => pending.resolve({ id: 9, name: 'Pantry' }));
  expect(onAdded).not.toHaveBeenCalled();
});

test('lists saved feeders and pre-fills both fields when editing', async () => {
  const user = userEvent.setup();
  const onAdded = vi.fn();
  renderWithProviders(<DrawerFeeders onAdded={onAdded} />);
  await user.click(await screen.findByRole('button', { name: 'Kitchen' }));
  expect(onAdded).toHaveBeenCalledWith(units[0]);
  await user.click(screen.getByRole('button', { name: 'Edit Porch' }));
  const form = within(screen.getByRole('dialog', { name: 'Edit feeder' }));
  expect(form.getByRole('textbox', { name: /Feeder name/ })).toHaveValue('Porch');
  const url = form.getByRole('textbox', { name: /Feeder URL/ });
  expect(url).toHaveValue('http://porch.local');
  await user.clear(url);
  await user.type(url, 'ftp://porch.local');
  await user.click(form.getByRole('button', { name: 'Save feeder' }));
  expect(updateFeeder).not.toHaveBeenCalled();
  await user.clear(url);
  await user.type(url, 'https://porch.local');
  const updated = { ...units[1], connection_url: 'https://porch.local' };
  updateFeeder.mockResolvedValueOnce(updated);
  await user.click(form.getByRole('button', { name: 'Save feeder' }));
  expect(updateFeeder).toHaveBeenCalledExactlyOnceWith(2, 'Porch', 'https://porch.local');
  expect(onAdded).toHaveBeenLastCalledWith(updated);
});

test('deletes only the named unit after confirmation, allowing cancel and retry', async () => {
  const user = userEvent.setup();
  const onAdded = vi.fn();
  renderWithProviders(<DrawerFeeders onAdded={onAdded} />);
  await user.click(await screen.findByRole('button', { name: 'Delete Kitchen' }));
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(deleteFeeder).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Delete Kitchen' }));
  const form = within(screen.getByRole('dialog', { name: 'Delete Kitchen?' }));
  deleteFeeder.mockRejectedValueOnce(new Error('Could not delete the feeder. Try again.'));
  await user.click(form.getByRole('button', { name: 'Delete feeder' }));
  expect(form.getByRole('alert')).toHaveTextContent('Could not delete');
  await user.click(form.getByRole('button', { name: 'Delete feeder' }));
  expect(deleteFeeder).toHaveBeenLastCalledWith(1);
  expect(onAdded).toHaveBeenCalledExactlyOnceWith(null);
});
