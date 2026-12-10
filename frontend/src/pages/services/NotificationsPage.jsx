import { useRef, useState } from 'react';
import { Alert, Button } from '@mui/material';
import ShowcasePageShell from '../../components/app/ShowcasePageShell';

export default function NotificationsPage({ sendSample }) {
  const sendingRef = useRef(false);
  const [state, setState] = useState('ready');
  async function send() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setState('sending');
    try {
      await sendSample();
      setState('sent');
    } catch {
      setState('error');
    } finally {
      sendingRef.current = false;
    }
  }
  return (
    <ShowcasePageShell
      title="Notifications"
      description="Send a notification to your account. Open the bell in the header, then select the message to visit the calendar."
    >
      <Button
        variant="contained"
        sx={{ alignSelf: 'flex-start' }}
        disabled={state === 'sending'}
        onClick={send}
      >
        {state === 'sending' ? 'Sending…' : 'Send me a sample notification'}
      </Button>
      {state === 'sent' && (
        <Alert severity="success" role="status">
          Your sample is in the notification bell.
        </Alert>
      )}
      {state === 'error' && (
        <Alert severity="error">The notification could not be sent. Try again.</Alert>
      )}
    </ShowcasePageShell>
  );
}
