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
  await user.type(screen.getByLabelText('Feeder name'), 'Kitchen');
  await user.click(button('Save feeder'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please try again.');
  expect(screen.getByLabelText('Feeder name')).toHaveValue('Kitchen');
  await user.click(button('Try again'));
  expect(saved).toHaveBeenCalledWith(feeder);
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
