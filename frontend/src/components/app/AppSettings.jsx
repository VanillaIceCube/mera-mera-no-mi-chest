import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Typography } from '@mui/material';
import RequestStatus from './RequestStatus';
import { getSettings } from '../../services/settings/settingsApiClient';

const messages = {
  loading: 'Loading settings…',
  ready: 'No settings available yet.',
  error: 'Couldn’t load settings.',
};

export default function AppSettings() {
  const [status, setStatus] = useState('loading');
  const retryingRef = useRef(false);
  const messageRef = useRef(null);

  useEffect(() => {
    if (status !== 'loading') return;
    const controller = new AbortController();
    getSettings(controller.signal).then(
      () => {
        if (!controller.signal.aborted) setStatus('ready');
      },
      () => {
        if (!controller.signal.aborted) setStatus('error');
      },
    );
    return () => controller.abort();
  }, [status]);

  useLayoutEffect(() => {
    if (retryingRef.current) {
      messageRef.current.focus();
      retryingRef.current = status === 'loading';
    }
  }, [status]);

  function retry() {
    retryingRef.current = true;
    setStatus('loading');
  }

  if (status !== 'ready') {
    return (
      <RequestStatus
        compact
        messageRef={messageRef}
        onRetry={status === 'error' ? retry : undefined}
      >
        {messages[status]}
      </RequestStatus>
    );
  }
  return (
    <Typography ref={messageRef} tabIndex={-1} role="status" variant="body2">
      {messages[status]}
    </Typography>
  );
}
