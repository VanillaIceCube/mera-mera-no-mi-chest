import { Box, Button, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import styles from './AuthForm.module.css';

export function AuthLink({ to, children }) {
  return (
    <RouterLink className={styles.link} to={to}>
      {children}
    </RouterLink>
  );
}

export default function AuthForm({
  title,
  onSubmit,
  isSubmitting,
  submitLabel,
  footer,
  children,
  embedded = false,
}) {
  const Frame = embedded ? 'section' : 'main';
  return (
    <Frame className={embedded ? styles.embedded : styles.page}>
      <div className={styles.layout}>
        <header className={styles.identity}>
          <p className={styles.eyebrow}>Richard’s dog feeder</p>
          <p className={styles.wordmark}>
            Sabo’s <em>Galley</em>
          </p>
        </header>
        <div className={styles.column}>
          <Box
            component="form"
            className={styles.form}
            aria-label={title}
            autoComplete={embedded ? 'off' : 'on'}
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <Typography component={embedded ? 'h2' : 'h1'} variant="h4" sx={{ mb: 3 }}>
              {title}
            </Typography>
            <Stack spacing={2.5}>
              {children}
              <Button
                className={styles.submit}
                fullWidth
                type="submit"
                disabled={isSubmitting}
                variant="contained"
              >
                {submitLabel}
              </Button>
              {footer && (
                <Typography variant="body2" color="text.secondary">
                  {footer}
                </Typography>
              )}
            </Stack>
          </Box>
        </div>
      </div>
    </Frame>
  );
}
