import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HomePage from './HomePage';
import { renderWithProviders } from '../../test-helpers/utils';

describe('HomePage', () => {
  test('welcomes the user and opens component navigation', async () => {
    const onOpenComponents = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<HomePage onOpenComponents={onOpenComponents} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Welcome to Mera Mera no Mi Chest!' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Explore components' }));
    expect(onOpenComponents).toHaveBeenCalledOnce();
  });
});
