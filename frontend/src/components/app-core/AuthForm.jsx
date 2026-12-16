import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { visuallyHidden } from '@mui/utils';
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
  hideTitle = false,
  onSubmit,
  isSubmitting,
  submitLabel,
  footer,
  children,
}) {
  return (
    <main className="galley-page">
      <Paper elevation={3} className="galley-paper">
        <p className="galley-brand">
          Sabo’s <em>Galley</em>
        </p>
        <Box
          component="form"
          className={styles.form}
          aria-label={title}
          autoComplete="on"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <Typography component="h1" variant="h4" sx={hideTitle ? visuallyHidden : { mb: 3 }}>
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
      </Paper>
    </main>
  );
}
