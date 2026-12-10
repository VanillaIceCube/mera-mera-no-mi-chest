import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import EmailPage from './EmailPage';
import { getPasswordResetEmailPreview } from '../../services/authentication/authApiClient';
vi.mock('../../services/authentication/authApiClient', () => ({
  getPasswordResetEmailPreview: vi.fn(),
}));
test('renders the server preview and links to the sample reset form', async () => {
  getPasswordResetEmailPreview.mockResolvedValue({
    subject: 'Sample subject',
    body: 'Sample body',
  });
  renderWithProviders(<EmailPage />);
  await userEvent.click(screen.getByRole('button', { name: 'Preview reset email' }));
  expect(await screen.findByRole('heading', { name: 'Sample subject' })).toBeVisible();
  expect(screen.getByText('Sample body')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Follow the preview reset link' })).toHaveAttribute(
    'href',
    '/pages/account-access?screen=reset',
  );
});
