import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test-helpers/utils';
import RequestStatus from './RequestStatus';

test('announces a pending request without offering a second request', () => {
  renderWithProviders(<RequestStatus>Loading your feeder…</RequestStatus>);
  expect(screen.getByRole('status')).toHaveTextContent('Loading your feeder…');
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('retries the failed request from the status panel', async () => {
  const retry = vi.fn();
  renderWithProviders(<RequestStatus onRetry={retry}>Couldn’t load your feeder.</RequestStatus>);
  expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load your feeder.');
  await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledOnce();
});
