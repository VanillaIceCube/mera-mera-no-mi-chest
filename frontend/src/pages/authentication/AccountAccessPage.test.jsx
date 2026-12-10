import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import AccountAccessPage from './AccountAccessPage';
test('walks through recovery without touching the current session or sending requests', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const user = userEvent.setup();
  sessionStorage.setItem('accessToken', 'current');
  renderWithProviders(<AccountAccessPage />);
  await user.click(screen.getByRole('button', { name: 'Recover password' }));
  await user.click(screen.getByRole('button', { name: 'Send Reset Link' }));
  expect(screen.getByRole('link', { name: 'Preview the email' })).toHaveAttribute(
    'href',
    '/services/email',
  );
  expect(sessionStorage.getItem('accessToken')).toBe('current');
  expect(fetch).not.toHaveBeenCalled();
  sessionStorage.clear();
});
