import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import SettingsDemoPage from './SettingsDemoPage';
test('keeps the chosen density in this preview when the dialog closes', async () => {
  const user = userEvent.setup();
  renderWithProviders(<SettingsDemoPage />);
  await user.click(screen.getByRole('button', { name: 'Open sample settings' }));
  await user.click(screen.getByLabelText('Compact list spacing'));
  await user.click(screen.getByRole('button', { name: 'Close settings' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Compact spacing');
});
