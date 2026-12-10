import { createTheme } from '@mui/material/styles';

const colors = {
  surface: '#fcf5e3',
  field: '#fffaf0',
  ink: '#172d37',
  secondary: '#43565a',
  rule: '#b9aa8e',
  control: '#887758',
  action: '#ab3321',
  hover: '#912817',
};
const overlay = {
  border: '2px solid ' + colors.ink,
  borderRadius: 8,
  boxShadow: '3px 3px ' + colors.ink,
};

export default createTheme({
  palette: {
    primary: { main: colors.action, dark: colors.hover, contrastText: colors.surface },
    text: { primary: colors.ink, secondary: colors.secondary },
    background: { default: colors.surface, paper: colors.surface },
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
          '--page-background': colors.surface,
          '--page-text': colors.ink,
          '--surface-background': colors.surface,
          '--field-background': colors.field,
          '--selected-background': '#f4dc9d',
          '--surface-text': colors.ink,
          '--secondary-text': colors.secondary,
          '--divider': colors.rule,
          '--action': colors.action,
          '--action-hover': colors.hover,
          '--action-text': '#fff9e8',
          '--action-disabled': '#715641',
        },
        '.galley-brand': {
          textAlign: 'center',
          borderBlock: '4px double #96815b',
          padding: '22px 0',
          '& .eyebrow': {
            margin: 0,
            color: '#79522b',
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
          },
          '& .wordmark': {
            margin: '4px 0 0',
            font: '500 clamp(48px, 13vw, 68px)/1.04 Georgia, serif',
            letterSpacing: '-0.065em',
            '& em': { color: colors.action },
          },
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
    MuiDialog: { styleOverrides: { paper: overlay } },
    MuiDialogTitle: { styleOverrides: { root: { fontFamily: 'Georgia, serif' } } },
    MuiTextField: {
      styleOverrides: {
        root: {
          variants: [{ props: { variant: 'outlined' }, style: { backgroundColor: colors.field } }],
        },
      },
    },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: colors.control } } },
  },
});
