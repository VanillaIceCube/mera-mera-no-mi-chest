import { useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { Alert, Box, Button, TextField } from '@mui/material';
import AuthForm from '../../components/app-core/AuthForm';
import ShowcasePageShell from '../../components/app/ShowcasePageShell';

const screens = {
  login: {
    label: 'Sign in',
    title: 'Login',
    action: 'Login',
    fields: ['Email', 'Password'],
    result: 'Sign-in preview complete.',
  },
  register: {
    label: 'Register',
    title: 'Create account',
    action: 'Register',
    fields: ['Email', 'Username (optional)', 'Password', 'Confirm Password'],
    result: 'Registration preview complete.',
  },
  recover: {
    label: 'Recover password',
    title: 'Reset your password',
    action: 'Send Reset Link',
    fields: ['Email'],
    result: 'If that account exists, we sent a password reset link.',
  },
  reset: {
    label: 'Reset password',
    title: 'Choose a new password',
    action: 'Reset Password',
    fields: ['New Password', 'Confirm Password'],
    result: 'Password reset preview complete.',
  },
};

export default function AccountAccessPage() {
  const [params, setParams] = useSearchParams();
  const [completed, setCompleted] = useState('');
  const requested = params.get('screen');
  const screen = Object.hasOwn(screens, requested) ? requested : 'login';
  const current = screens[screen];
  return (
    <ShowcasePageShell
      title="Account access"
      description="Walk through the account forms using sample details. Your current session stays signed in."
    >
      <Box
        role="group"
        aria-label="Account screen"
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
      >
        {Object.entries(screens).map(([key, item]) => (
          <Button
            key={key}
            aria-pressed={screen === key}
            variant={screen === key ? 'contained' : 'outlined'}
            onClick={() => {
              setCompleted('');
              setParams({ screen: key });
            }}
          >
            {item.label}
          </Button>
        ))}
      </Box>
      <AuthForm
        embedded
        title={current.title}
        submitLabel={current.action}
        onSubmit={() => setCompleted(screen)}
      >
        {current.fields.map((label) => {
          const password = label.toLowerCase().includes('password');
          return (
            <TextField
              fullWidth
              key={label}
              label={label}
              type={password ? 'password' : 'text'}
              value={
                password
                  ? 'example-password'
                  : label === 'Email'
                    ? 'reader@example.test'
                    : 'sample-reader'
              }
              slotProps={{ htmlInput: { readOnly: true } }}
            />
          );
        })}
      </AuthForm>
      {completed === screen && (
        <Alert severity="success" role="status">
          {current.result}{' '}
          {screen === 'recover' && <Link to="/services/email">Preview the email</Link>}
        </Alert>
      )}
    </ShowcasePageShell>
  );
}
