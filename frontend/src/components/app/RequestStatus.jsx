import { useMatch } from 'react-router';
import { Button, CircularProgress, Paper } from '@mui/material';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import ExtensionOutlined from '@mui/icons-material/ExtensionOutlined';
import styles from './RequestStatus.module.css';

export default function RequestStatus({
  children,
  onRetry,
  compact = false,
  disabled = false,
  messageRef,
}) {
  return (
    <div className={styles.panel} data-compact={compact} data-error={Boolean(onRetry)}>
      <div
        role={onRetry ? 'alert' : 'status'}
        className={styles.message}
        ref={messageRef}
        tabIndex={messageRef ? -1 : undefined}
      >
        {onRetry ? (
          <ErrorOutlineRounded fontSize="small" />
        ) : (
          <CircularProgress size={18} aria-hidden="true" />
        )}
        <span>{children}</span>
      </div>
      {onRetry && (
        <Button
          variant={compact ? 'text' : 'outlined'}
          startIcon={<RefreshRounded fontSize="small" />}
          onClick={onRetry}
          disabled={disabled}
        >
          {compact ? 'Retry' : 'Try again'}
        </Button>
      )}
    </div>
  );
}

export function PageStatus({ children, onRetry }) {
  const connections = useMatch('/connections/*');
  return (
    <main className="galley-page">
      <Paper elevation={3} className="galley-paper">
        {connections ? (
          <h1 className={styles.heading}>
            <ExtensionOutlined />
            Connected apps
          </h1>
        ) : (
          <h1 className="galley-brand">
            Sabo’s <em>Galley</em>
          </h1>
        )}
        <RequestStatus onRetry={onRetry}>{children}</RequestStatus>
      </Paper>
    </main>
  );
}
