import { createTheme } from '@mui/material/styles';

const colors = {
  canvas: '#f1f5f9',
  surface: '#ffffff',
  ink: '#142338',
  secondary: '#475569',
  rule: '#cbd5e1',
  control: '#64748b',
  action: '#1849c6',
  hover: '#123a9f',
};
const overlay = {
  border: '1px solid ' + colors.rule,
  borderRadius: 10,
  boxShadow: '0 8px 32px rgb(20 35 56 / 14%)',
};

export default createTheme({
  palette: {
    primary: { main: colors.action, dark: colors.hover, contrastText: colors.surface },
    text: { primary: colors.ink, secondary: colors.secondary },
    background: { default: colors.canvas, paper: colors.surface },
    divider: colors.rule,
    error: { main: '#b42318' },
    success: { main: '#166534' },
  },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    h4: {
      fontSize: 'clamp(1.625rem, 3vw, 2rem)',
      lineHeight: 1.2,
      letterSpacing: '-0.035em',
      fontWeight: 700,
    },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 6 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':root': {
          '--page-background': colors.canvas,
          '--page-text': colors.ink,
          '--surface-background': colors.surface,
          '--surface-text': colors.ink,
          '--secondary-text': colors.secondary,
          '--divider': colors.rule,
          '--action': colors.action,
        },
        ':focus-visible, .MuiButtonBase-root.Mui-focusVisible': {
          outline: '2px solid ' + colors.action,
          outlineOffset: 2,
          boxShadow: '0 0 0 2px ' + colors.surface,
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44 } },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: colors.surface,
          color: colors.ink,
          boxShadow: 'none',
          borderBottom: '1px solid ' + colors.rule,
        },
      },
    },
    MuiPopover: { styleOverrides: { paper: overlay } },
    MuiMenu: { styleOverrides: { paper: overlay } },
    MuiTextField: {
      styleOverrides: {
        root: {
          variants: [
            { props: { variant: 'outlined' }, style: { backgroundColor: colors.surface } },
          ],
        },
      },
    },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: colors.control } } },
  },
});
