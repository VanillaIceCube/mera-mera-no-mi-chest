import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import ConnectedAppRow from './ConnectedAppRow';

test('identifies the application being revoked', async () => {
  const onRevoke = vi.fn();
  renderWithProviders(
    <ConnectedAppRow name="Example" clientId="example-client" onRevoke={onRevoke} />,
  );
  expect(screen.getByText('example-client')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Revoke Example' }));
  expect(onRevoke).toHaveBeenCalledOnce();
});
