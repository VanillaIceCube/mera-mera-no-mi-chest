import { CssBaseline } from '@mui/material';
import { SnackbarProvider } from '../components/app-core/AppSnackbar';
import appTheme from '../theme';
import { render } from '@testing-library/react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { MemoryRouter } from 'react-router';

// Shared test setup: disable MUI ripples (act warnings).
const testTheme = createTheme(appTheme, {
  components: {
    MuiButtonBase: {
      defaultProps: {
        disableRipple: true,
      },
    },
  },
});

export function renderWithProviders(ui, { routeEntries = ['/'], ...renderOptions } = {}) {
  function Providers({ children }) {
    return (
      <ThemeProvider theme={testTheme}>
        <CssBaseline />
        <SnackbarProvider>
          <MemoryRouter initialEntries={routeEntries}>{children}</MemoryRouter>
        </SnackbarProvider>
      </ThemeProvider>
    );
  }
  return render(ui, { wrapper: Providers, ...renderOptions });
}
