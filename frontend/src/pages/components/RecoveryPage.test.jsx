import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import RecoveryPage from './RecoveryPage';
test('recovers from a failed sample request', async () => {
  const user = userEvent.setup();
  renderWithProviders(<RecoveryPage />);
  expect(screen.getByRole('status')).toHaveTextContent('No items yet.');
  await user.click(screen.getByRole('radio', { name: 'Failed' }));
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(screen.getByRole('status')).toHaveTextContent('Loading items');
  expect(await screen.findByText(/1 item loaded/)).toBeVisible();
});
