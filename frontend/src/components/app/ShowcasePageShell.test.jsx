import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test-helpers/utils';
import ShowcasePageShell from './ShowcasePageShell';
test('provides a main landmark and a page heading', () => {
  renderWithProviders(
    <ShowcasePageShell title="Example" description="Try the control.">
      Sample control
    </ShowcasePageShell>,
  );
  expect(screen.getByRole('main')).toHaveTextContent('Sample control');
  expect(screen.getByRole('heading', { level: 1, name: 'Example' })).toBeVisible();
});
