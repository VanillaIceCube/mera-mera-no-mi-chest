import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Alert, Button, Paper, TextField, Typography } from '@mui/material';
import ShowcasePageShell from '../../components/app/ShowcasePageShell';
import { getPasswordResetEmailPreview } from '../../services/authentication/authApiClient';

export default function EmailPage() {
  const [email, setEmail] = useState(null);
  const loadingRef = useRef(false);
  const [state, setState] = useState('ready');
  async function preview() {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setState('loading');
    try {
      setEmail(await getPasswordResetEmailPreview());
      setState('ready');
    } catch {
      setState('error');
    } finally {
      loadingRef.current = false;
    }
  }
  return (
    <ShowcasePageShell
      title="Email"
      description="Walk through the password-reset request and read the email the app would send. This preview uses a sample address and sends no mail."
    >
      <Paper variant="outlined" sx={{ p: 3, maxWidth: 600 }}>
        <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
          Reset your password
        </Typography>
        <TextField
          label="Sample email address"
          value="reader@example.test"
          size="small"
          fullWidth
          slotProps={{ htmlInput: { readOnly: true } }}
        />
        <Button variant="contained" sx={{ mt: 2 }} onClick={preview} disabled={state === 'loading'}>
          {state === 'loading' ? 'Loading email…' : 'Preview reset email'}
        </Button>
      </Paper>
      {state === 'error' && (
        <Alert severity="error">The email preview could not be loaded. Try again.</Alert>
      )}
      {email && (
        <Paper variant="outlined" sx={{ p: 3, maxWidth: 600 }}>
          <Typography variant="body2" color="text.secondary">
            To reader@example.test
          </Typography>
          <Typography variant="h6" component="h2">
            {email.subject}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', my: 2 }}>
            {email.body}
          </Typography>
          <Button component={Link} to="/pages/account-access?screen=reset" variant="outlined">
            Follow the preview reset link
          </Button>
        </Paper>
      )}
    </ShowcasePageShell>
  );
}
