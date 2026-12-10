import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppNavigationDrawer from './AppNavigationDrawer';
import { renderWithProviders } from '../../test-helpers/utils';

describe('AppNavigationDrawer', () => {
  test('omits account settings when signed out on /login/', () => {
    sessionStorage.clear();
    renderWithProviders(<AppNavigationDrawer open setOpen={vi.fn()} />, {
      routeEntries: ['/login/'],
    });
    expect(screen.getByRole('navigation')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument();
  });

  test('renders generic navigation without workspace controls', () => {
    renderWithProviders(<AppNavigationDrawer open setOpen={vi.fn()} />);

    expect(screen.getByText('Mera Mera no Mi Chest')).toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Components' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Calendar' })).toHaveAttribute(
      'href',
      '/components/calendar',
    );
    expect(screen.getByRole('link', { name: 'Status messages' })).toHaveAttribute(
      'href',
      '/components/status-messages',
    );
    const services = screen.getByRole('list', { name: 'Services' });
    expect(within(services).getByRole('link', { name: 'MCP connections' })).toHaveAttribute(
      'href',
      '/connections',
    );
    expect(screen.queryByText(/Workspace/)).not.toBeInTheDocument();
  });

  test('closes from the close control', async () => {
    const user = userEvent.setup();
    const setOpen = vi.fn();
    renderWithProviders(<AppNavigationDrawer open setOpen={setOpen} />);

    await user.click(screen.getByLabelText('close navigation'));

    expect(setOpen).toHaveBeenCalledWith(false);
  });
});
