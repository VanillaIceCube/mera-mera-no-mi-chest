import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import CalendarPage from './CalendarPage';

test('selects today with the shared calendar', async () => {
  const user = userEvent.setup();
  renderWithProviders(<CalendarPage />);
  expect(screen.getByRole('status')).toHaveTextContent('No date selected.');
  await user.click(screen.getByRole('button', { name: /open choose a date calendar/i }));
  await user.click(await screen.findByRole('button', { name: 'Today' }));
  expect(screen.getByRole('status')).toHaveTextContent(/Selected date: \d{4}-\d{2}-\d{2}/);
});
