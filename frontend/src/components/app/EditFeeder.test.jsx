import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteFeeder, saveFeeder } from '../../services/feeders/feederClient';
import { renderWithProviders } from '../../test-helpers/utils';
import EditFeeder from './EditFeeder';

vi.mock('../../services/feeders/feederClient', () => ({
  deleteFeeder: vi.fn(),
  saveFeeder: vi.fn(),
}));

const feeder = { id: 42, name: 'Kitchen' };
const button = (name) => screen.getByRole('button', { name });

test('returns from delete confirmation to the unsaved name', async () => {
  const user = userEvent.setup();
  renderWithProviders(<EditFeeder feeder={feeder} onClose={vi.fn()} onSaved={vi.fn()} />);
  expect(screen.getByText('ID 42')).toBeVisible();
  await user.type(screen.getByLabelText('New name'), ' upstairs');
  await user.click(button('Delete feeder'));
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Delete Kitchen?');
  expect(button('Keep feeder')).toHaveFocus();
  await user.click(button('Keep feeder'));
  expect(screen.getByLabelText('New name')).toHaveValue('Kitchen upstairs');
  expect(deleteFeeder).not.toHaveBeenCalled();
});

test('keeps the draft after an unsuccessful save and retries with the same name', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  saveFeeder.mockRejectedValueOnce(new Error('Please try again.')).mockResolvedValueOnce(feeder);
  renderWithProviders(<EditFeeder onClose={vi.fn()} onSaved={saved} />);
  await user.click(button('Save feeder'));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a feeder name.');
  expect(screen.getByLabelText('Feeder name')).toHaveAccessibleDescription('Enter a feeder name.');
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  await user.type(screen.getByLabelText('Feeder name'), 'Kitchen');
  await user.click(button('Save feeder'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
  expect(screen.getByLabelText('Feeder name')).toHaveValue('Kitchen');
  expect(screen.queryByRole('button', { name: 'Save feeder' })).not.toBeInTheDocument();
  await user.click(button('Retry'));
  expect(saved).toHaveBeenCalledWith(feeder);
});

test('retries a failed rename with the draft name and a single retry action', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  const renamed = { ...feeder, name: 'Pantry' };
  saveFeeder
    .mockRejectedValueOnce(new Error('Couldn’t save the new name.'))
    .mockResolvedValueOnce(renamed);
  renderWithProviders(<EditFeeder feeder={feeder} onClose={vi.fn()} onSaved={saved} />);
  const input = screen.getByLabelText('New name');
  await user.clear(input);
  await user.type(input, renamed.name);
  await user.click(button('Save name'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t save the new name.');
  expect(input).toHaveValue(renamed.name);
  expect(button('Cancel')).toBeEnabled();
  expect(screen.queryByRole('button', { name: /Save name|Try again/ })).not.toBeInTheDocument();
  await user.click(button('Retry'));
  expect(saveFeeder).toHaveBeenLastCalledWith(renamed);
  expect(saved).toHaveBeenCalledWith(renamed);
});

test('editing a failed rename clears the error and restores Save name', async () => {
  const user = userEvent.setup();
  saveFeeder.mockRejectedValueOnce(new Error('Couldn’t save the new name.'));
  renderWithProviders(<EditFeeder feeder={feeder} onClose={vi.fn()} onSaved={vi.fn()} />);
  const input = screen.getByLabelText('New name');
  await user.type(input, ' A{Enter}');
  expect(await screen.findByRole('button', { name: 'Retry' })).toBeEnabled();
  await user.type(input, '1');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  expect(button('Save name')).toBeEnabled();
});

test('retries a failed deletion only when requested', async () => {
  const user = userEvent.setup();
  const saved = vi.fn();
  deleteFeeder.mockRejectedValueOnce(new Error('Delete failed.')).mockResolvedValueOnce();
  renderWithProviders(<EditFeeder feeder={feeder} onClose={vi.fn()} onSaved={saved} />);
  await user.click(button('Delete feeder'));
  await user.click(button('Delete feeder'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Delete failed.');
  expect(button('Keep feeder')).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Delete feeder' })).not.toBeInTheDocument();
  expect(saved).not.toHaveBeenCalled();
  await user.click(button('Retry'));
  expect(deleteFeeder).toHaveBeenCalledTimes(2);
  expect(deleteFeeder).toHaveBeenLastCalledWith(42);
  expect(saved).toHaveBeenCalledWith(null);
});

test('a failed delete can be cancelled without sending a second delete', async () => {
  const user = userEvent.setup();
  deleteFeeder.mockRejectedValueOnce(new Error('Delete failed.'));
  renderWithProviders(<EditFeeder feeder={feeder} onClose={vi.fn()} onSaved={vi.fn()} />);
  await user.click(button('Delete feeder'));
  await user.click(button('Delete feeder'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Delete failed.');
  await user.keyboard('{Escape}');
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Manage feeder');
  expect(deleteFeeder).toHaveBeenCalledExactlyOnceWith(42);
});
