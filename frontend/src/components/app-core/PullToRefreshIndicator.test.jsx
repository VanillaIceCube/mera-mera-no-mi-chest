import { screen } from '@testing-library/react';

import PullToRefreshIndicator from './PullToRefreshIndicator';
import { renderWithProviders } from '../../test-helpers/utils';

describe('PullToRefreshIndicator', () => {
  test('clears the announcement after cancellation and completion', () => {
    const view = renderWithProviders(<PullToRefreshIndicator />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    view.rerender(<PullToRefreshIndicator isPulling />);
    expect(screen.getByRole('status', { name: 'Pull to refresh' })).toBeInTheDocument();

    view.rerender(<PullToRefreshIndicator isPulling refreshReady />);
    expect(screen.getByRole('status', { name: 'Release to refresh' })).toBeInTheDocument();
    view.rerender(<PullToRefreshIndicator isRefreshing />);
    expect(screen.getByRole('status', { name: 'Refreshing' })).toBeInTheDocument();
    view.rerender(<PullToRefreshIndicator />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    view.rerender(<PullToRefreshIndicator isPulling />);
    expect(screen.getByRole('status', { name: 'Pull to refresh' })).toBeInTheDocument();
    view.rerender(<PullToRefreshIndicator />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
