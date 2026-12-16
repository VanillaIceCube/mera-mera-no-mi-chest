import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppNavigationDrawer from './AppNavigationDrawer';
import { renderWithProviders } from '../../test-helpers/utils';
import { clearSession, startSession } from '../../services/authentication/sessionState';

vi.mock('../../services/feedback/feedbackClient', async (original) => ({
  ...(await original()),
  loadFeedbackRepository: vi.fn().mockResolvedValue('VanillaIceCube/mera-mera-no-mi-chest'),
}));
beforeEach(() => clearSession());

describe('AppNavigationDrawer', () => {
  test('omits account settings when signed out on /login/', () => {
    renderWithProviders(<AppNavigationDrawer open setOpen={vi.fn()} />, {
      routeEntries: ['/login/'],
    });
    expect(screen.getByRole('navigation')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Feeders' })).not.toBeInTheDocument();
  });

  test('shows account actions and returns to Home', async () => {
    const user = userEvent.setup();
    const setOpen = vi.fn();
    startSession({ access: 'access', refresh: 'refresh' });
    renderWithProviders(<AppNavigationDrawer open setOpen={setOpen} />);

    expect(screen.getByRole('heading', { name: 'Sabo’s Galley' })).toBeVisible();
    expect(await screen.findByRole('button', { name: 'Send feedback' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeVisible();
    const home = screen.getByRole('link', { name: 'Home' });
    expect(home).toHaveAttribute('href', '/');
    expect(home).toHaveAttribute('aria-current', 'page');
    await user.click(home);
    expect(setOpen).toHaveBeenCalledWith(false);
  });

  test('closes from the close control', async () => {
    const user = userEvent.setup();
    const setOpen = vi.fn();
    renderWithProviders(<AppNavigationDrawer open setOpen={setOpen} />);

    await user.click(screen.getByLabelText('close navigation'));

    expect(setOpen).toHaveBeenCalledWith(false);
  });
});
