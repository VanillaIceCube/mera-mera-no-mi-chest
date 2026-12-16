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
  brass: '#b77a27',
  headerRule: '#b7a17a',
  disabled: '#ddd5c5',
  muted: '#655b4d',
  warning: '#fff0ce',
  warningBorder: '#d2a768',
  warningText: '#87501d',
};
const serif = 'Georgia, serif';
const panel = {
  border: '1.5px solid ' + colors.ink,
  borderRadius: 10,
  boxShadow: '0 8px 25px #172d3721',
};
const panelRadius = 9;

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
    h6: { fontFamily: serif, fontWeight: 600, letterSpacing: '-0.025em' },
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    h4: {
      fontFamily: serif,
      fontSize: 'clamp(1.625rem, 3vw, 2rem)',
      lineHeight: 1.2,
      letterSpacing: '-0.035em',
      fontWeight: 500,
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
          '--warning-background': colors.warning,
          '--warning-border': colors.warningBorder,
          '--warning-text': colors.warningText,
          '--header-rule': colors.headerRule,
          '--serif': serif,
          '--brass': colors.brass,
          '--panel-radius': panelRadius + 'px',
          '--action': colors.action,
        },
        '.dialog-header': {
          '& .dialog-icon': {
            display: 'grid',
            placeItems: 'center',
            width: 34,
            height: 34,
            flexShrink: 0,
            border: '1px solid var(--divider)',
            borderRadius: 10,
            background: 'var(--field-background)',
          },
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        },
        '.galley-page': {
          minHeight: 'calc(100dvh - 68px)',
          overflowWrap: 'anywhere',
          padding: 'clamp(16px, 6vw, 56px) 12px 40px',
        },
        '.galley-page-centered': {
          display: 'grid',
          alignContent: 'center',
          minHeight: '100dvh',
          paddingBlock: 'clamp(16px, 6vw, 56px)',
          '& .galley-paper': { width: '100%' },
        },
        '.galley-paper': {
          maxWidth: 464,
          marginInline: 'auto',
          padding: 'clamp(16px, 5vw, 32px)',
        },
        '.galley-heading': {
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          margin: 0,
          font: '500 clamp(1.5rem, 6vw, 2rem)/1.15 ' + serif,
          letterSpacing: '-0.04em',
          borderBottom: '4px double ' + colors.rule,
          paddingBottom: 16,
          '& svg': { color: colors.action, flexShrink: 0 },
        },
        '.galley-brand': {
          position: 'relative',
          textAlign: 'center',
          borderBlock: '4px double #96815b',
          padding: '22px 0',
          margin: 0,
          font: '500 clamp(42px, 13vw, 68px)/1.04 ' + serif,
          letterSpacing: '-0.065em',
          '& em': { color: colors.action },
          '& svg': {
            position: 'absolute',
            left: '50%',
            bottom: -9,
            transform: 'translateX(-50%)',
            width: 50,
            height: 24,
            paddingInline: 8,
            backgroundColor: colors.surface,
            color: colors.action,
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
      styleOverrides: {
        root: {
          minHeight: 44,
          '&.Mui-disabled': { color: colors.muted },
          variants: [
            {
              props: { variant: 'contained' },
              style: {
                minHeight: 48,
                border: '1.5px solid ' + colors.ink,
                fontSize: '0.9375rem',
                fontWeight: 650,
                '&.Mui-disabled': { backgroundColor: colors.disabled, borderColor: colors.rule },
              },
            },
            {
              props: { variant: 'outlined' },
              style: {
                minHeight: 48,
                borderColor: 'currentColor',
                '&.Mui-disabled': { borderColor: colors.rule, backgroundColor: colors.disabled },
              },
            },
            {
              props: { variant: 'raised' },
              style: {
                width: 'calc(100% - 3px)',
                minHeight: 52,
                fontSize: '1.05rem',
                fontWeight: 700,
                border: '2px solid ' + colors.ink,
                backgroundColor: colors.action,
                color: colors.surface,
                boxShadow: '3px 3px ' + colors.ink,
                '&:hover': { backgroundColor: colors.hover },
                '&:active': {
                  transform: 'translate(2px, 2px)',
                  boxShadow: '1px 1px ' + colors.ink,
                },
                '&.Mui-disabled': {
                  backgroundColor: colors.disabled,
                  boxShadow: 'none',
                  borderColor: colors.rule,
                },
              },
            },
          ],
        },
      },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: colors.ink,
          color: colors.surface,
          boxShadow: 'none',
          borderBottom: '3px double ' + colors.headerRule,
        },
      },
    },
    MuiPopover: { styleOverrides: { paper: panel } },
    MuiDialog: {
      styleOverrides: {
        paper: {
          ...panel,
          margin: 16,
          width: 'calc(100% - 32px)',
          maxHeight: 'calc(100dvh - 32px)',
          padding: 'clamp(16px, 5.5vw, 25px)',
          fontSize: '0.875rem',
          maxWidth: 410,
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          flex: 1,
          padding: 0,
          font: '500 clamp(1.5rem, 8vw, 2.125rem)/1.1 ' + serif,
          letterSpacing: '-0.047em',
          overflowWrap: 'anywhere',
        },
      },
    },
    MuiDialogActions: {
      defaultProps: { disableSpacing: true },
      styleOverrides: {
        root: {
          padding: 0,
          marginTop: 22,
          alignItems: 'stretch',
          gap: 10,
          '& > .MuiButton-root': { flex: 1, paddingInline: 6 },
          '& > .MuiButton-outlined:not(.Mui-disabled)': {
            color: colors.ink,
            borderColor: colors.rule,
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: panelRadius,
          border: '1px solid ' + colors.rule,
          variants: [
            {
              props: { severity: 'warning' },
              style: {
                backgroundColor: colors.warning,
                color: colors.warningText,
                borderColor: colors.warningBorder,
              },
            },
          ],
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          variants: [{ props: { variant: 'outlined' }, style: { backgroundColor: colors.field } }],
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 8 },
        notchedOutline: { borderColor: colors.control },
      },
    },
  },
});
