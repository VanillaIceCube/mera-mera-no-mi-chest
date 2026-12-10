import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import NotificationsPage from './NotificationsPage';
test('makes failures retryable and reports a successful delivery', async () => {
  const sendSample = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce();
  const user = userEvent.setup();
  renderWithProviders(<NotificationsPage sendSample={sendSample} />);
  const button = screen.getByRole('button', { name: 'Send me a sample notification' });
  await user.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be sent');
  await user.click(button);
  expect(await screen.findByRole('status')).toHaveTextContent('notification bell');
});
