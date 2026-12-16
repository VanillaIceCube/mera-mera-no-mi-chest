import { useId } from 'react';
import { Button, Dialog, DialogTitle, IconButton, DialogActions } from '@mui/material';
import Close from '@mui/icons-material/Close';
import MemoryOutlined from '@mui/icons-material/MemoryOutlined';
import RequestStatus from './RequestStatus';
import styles from './FeederDialog.module.css';

export default function FeederDialog({
  title,
  descriptionId,
  detail,
  deviceAction,
  onClose,
  busy,
  children,
}) {
  const titleId = useId();
  return (
    <Dialog
      open
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={busy ? undefined : onClose}
      maxWidth="xs"
    >
      <header className="dialog-header">
        <DialogTitle id={titleId}>{title}</DialogTitle>
        <IconButton aria-label="Close" disabled={busy} onClick={onClose}>
          <Close />
        </IconButton>
      </header>
      <div className={styles.device}>
        <span className={styles.chip}>
          <MemoryOutlined fontSize="small" />
        </span>
        <div className={styles.identity}>
          <strong>Nano ESP32</strong>
          {detail && <span>{detail}</span>}
        </div>
        {deviceAction}
      </div>
      {children}
    </Dialog>
  );
}

export function FeederActions({ action, busy, error, disabled, onCancel, deleting = false }) {
  return (
    <>
      {busy && <RequestStatus compact>{deleting ? 'Deleting…' : 'Saving…'}</RequestStatus>}
      {error && (
        <RequestStatus compact onRetry={(event) => event.currentTarget.form.requestSubmit()}>
          {error}
        </RequestStatus>
      )}
      <DialogActions>
        {!busy && !error && (
          <Button type="submit" variant="contained" disabled={disabled}>
            {action}
          </Button>
        )}
        <Button
          key={error ? 'failed' : deleting ? 'keep' : 'cancel'}
          autoFocus={deleting || Boolean(error)}
          variant="outlined"
          onClick={onCancel}
          disabled={busy}
        >
          {deleting ? 'Keep feeder' : 'Cancel'}
        </Button>
      </DialogActions>
    </>
  );
}
