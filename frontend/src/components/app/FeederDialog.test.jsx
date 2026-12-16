import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import FeederDialog, { FeederActions } from './FeederDialog';

test('keeps the device visible and prevents dismissal during a save', async () => {
  const onClose = vi.fn();
  renderWithProviders(
    <FeederDialog title="Manage feeder" detail="ID 42" busy onClose={onClose}>
      <FeederActions action="Save name" busy onCancel={onClose} />
    </FeederDialog>,
  );
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Manage feeder');
  expect(screen.getByText('ID 42')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Saving…');
  expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  await userEvent.keyboard('{Escape}');
  expect(onClose).not.toHaveBeenCalled();
});
