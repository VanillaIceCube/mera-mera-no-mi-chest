import { createTheme } from '@mui/material/styles';

const colors = {
  page: '#e7dcc5',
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
    background: { default: colors.page, paper: colors.surface },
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
          '--page-background': colors.page,
          '--surface-background': colors.surface,
          '--field-background': colors.field,
          '--selected-background': '#f4dc9d',
          '--surface-text': colors.ink,
          '--secondary-text': colors.secondary,
          '--divider': colors.rule,
          '--warning-background': '#fff0ce',
          '--warning-border': '#d2a768',
          '--warning-text': '#87501d',
          '--action': colors.action,
          '--action-hover': colors.hover,
          '--action-text': '#fff9e8',
          '--action-disabled': '#715641',
        },
        '.feeder-dialog.MuiDialog-paper': {
          margin: 16,
          width: 'calc(100% - 32px)',
          maxWidth: 410,
          maxHeight: 'calc(100dvh - 32px)',
          padding: 'clamp(16px, 5.5vw, 25px)',
          border: '1.5px solid ' + colors.ink,
          borderRadius: 10,
          boxShadow: '0 8px 25px #172d3721',
          fontSize: '0.875rem',
          '& .MuiDialogTitle-root': {
            padding: 0,
            font: '500 clamp(1.5rem, 8vw, 2.125rem)/1.1 Georgia, serif',
            letterSpacing: '-0.047em',
            overflowWrap: 'anywhere',
          },
          '& .MuiIconButton-root': { minWidth: 44, minHeight: 44 },
          '& .MuiButton-contained': {
            flex: 1,
            minHeight: 48,
            border: '1.5px solid ' + colors.ink,
            fontWeight: 650,
            fontSize: '0.9375rem',
            boxShadow: 'none',
          },
        },
        '.galley-page': {
          padding: 'clamp(16px, 6vw, 56px) 12px 40px',
        },
        '.galley-paper': {
          maxWidth: 464,
          marginInline: 'auto',
          padding: 'clamp(16px, 5vw, 32px)',
        },
        '.galley-brand': {
          textAlign: 'center',
          borderBlock: '4px double #96815b',
          padding: '22px 0',
          margin: 0,
          font: '500 clamp(42px, 13vw, 68px)/1.04 Georgia, serif',
          letterSpacing: '-0.065em',
          '& em': { color: colors.action },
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
