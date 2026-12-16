import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test-helpers/utils';
import GalleyPage from './GalleyPage';

test('keeps the page heading and content on the same paper for connected apps', () => {
  renderWithProviders(
    <GalleyPage title="Connected apps">
      <p>My apps</p>
    </GalleyPage>,
  );
  const title = screen.getByRole('heading', { name: 'Connected apps', level: 1 });
  expect(title.parentElement).toContainElement(screen.getByText('My apps'));
  expect(screen.getAllByRole('heading')).toHaveLength(1);
});
