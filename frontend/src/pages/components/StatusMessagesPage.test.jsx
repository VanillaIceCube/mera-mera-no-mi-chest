import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import StatusMessagesPage from './StatusMessagesPage';

test('previews success and error status messages', async () => {
  const showSnackbar = vi.fn();
  const user = userEvent.setup();
  renderWithProviders(<StatusMessagesPage showSnackbar={showSnackbar} />);
  for (const severity of ['success', 'error']) {
    await user.click(screen.getByRole('button', { name: 'Show ' + severity }));
    expect(showSnackbar).toHaveBeenCalledWith(severity, 'Example ' + severity + ' message.');
  }
});
