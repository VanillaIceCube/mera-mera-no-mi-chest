import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { Link as RouterLink } from 'react-router';
import GalleyPage from '../app/GalleyPage';
import styles from './AuthForm.module.css';

export function AuthField(props) {
  return <TextField fullWidth variant="outlined" {...props} />;
}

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
    <GalleyPage brandAs="p" centered>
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
          <Button type="submit" disabled={isSubmitting} variant="raised">
            {submitLabel}
          </Button>
          {footer && (
            <Typography variant="body2" color="text.secondary">
              {footer}
            </Typography>
          )}
        </Stack>
      </Box>
    </GalleyPage>
  );
}
