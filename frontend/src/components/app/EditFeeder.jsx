import { useState } from 'react';
import { Button, Dialog, DialogTitle, IconButton, Tooltip } from '@mui/material';
import Close from '@mui/icons-material/Close';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import MemoryOutlined from '@mui/icons-material/MemoryOutlined';
import { deleteFeeder, saveFeeder } from '../../services/feeders/feederClient';
import RequestStatus from './RequestStatus';
import styles from './EditFeeder.module.css';

export default function EditFeeder({ feeder, onClose, onSaved }) {
  const [name, setName] = useState(feeder?.name ?? '');
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [invalid, setInvalid] = useState(false);

  function confirmDelete(show) {
    setDeleting(show);
    setError('');
    setInvalid(false);
  }

  function cancel() {
    if (deleting) confirmDelete(false);
    else onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!deleting && !name.trim()) {
      setInvalid(true);
      event.currentTarget.elements.namedItem('name').focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (deleting) {
        await deleteFeeder(feeder.id);
        onSaved(null);
      } else {
        const saved = await saveFeeder({ id: feeder?.id, name: name.trim() });
        onSaved(saved);
      }
    } catch (reason) {
      setError(reason.message || 'Couldn’t save changes.');
      setBusy(false);
    }
  }

  const action = deleting ? 'Delete feeder' : feeder ? 'Save name' : 'Save feeder';

  return (
    <Dialog
      open
      aria-labelledby="edit-title"
      aria-describedby={deleting ? 'delete-description' : undefined}
      onClose={busy ? undefined : cancel}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { className: 'feeder-dialog' } }}
    >
      <form noValidate onSubmit={submit}>
        <div className={styles.header}>
          <DialogTitle id="edit-title">
            {deleting ? `Delete ${feeder.name}?` : feeder ? 'Manage feeder' : 'Set up feeder'}
          </DialogTitle>
          <IconButton aria-label="Close" disabled={busy} onClick={cancel}>
            <Close />
          </IconButton>
        </div>
        <div className={styles.device}>
          <span className={styles.chip}>
            <MemoryOutlined fontSize="small" />
          </span>
          <div className={styles.identity}>
            <strong>Nano ESP32</strong>
            {feeder && <span>ID {feeder.id}</span>}
          </div>
          {feeder && !deleting && (
            <Tooltip title="Delete feeder">
              <IconButton
                aria-label="Delete feeder"
                color="primary"
                disabled={busy}
                onClick={() => confirmDelete(true)}
              >
                <DeleteOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </div>
        {deleting ? (
          <p id="delete-description" className={styles.note}>
            This removes the pairing and the last confirmed request time.
          </p>
        ) : (
          <>
            <label htmlFor="feeder-name" className={styles.label}>
              {feeder ? 'New name' : 'Feeder name'}
            </label>
            <input
              id="feeder-name"
              name="name"
              className={styles.input}
              autoFocus
              autoComplete="off"
              placeholder="Kitchen"
              maxLength={48}
              required
              value={name}
              disabled={busy}
              aria-invalid={invalid}
              aria-describedby={invalid ? 'name-error' : undefined}
              onChange={(event) => {
                setName(event.target.value);
                setInvalid(false);
                setError('');
              }}
            />
            {invalid && (
              <RequestStatus compact error id="name-error">
                Enter a feeder name.
              </RequestStatus>
            )}
          </>
        )}
        {busy && <RequestStatus compact>{deleting ? 'Deleting…' : 'Saving…'}</RequestStatus>}
        {error && (
          <RequestStatus compact onRetry={(event) => event.currentTarget.form.requestSubmit()}>
            {error}
          </RequestStatus>
        )}
        <div className={styles.actions}>
          {!busy && !error && (
            <Button type="submit" variant="contained">
              {action}
            </Button>
          )}
          <Button
            key={error ? 'failed' : deleting ? 'keep' : 'cancel'}
            autoFocus={deleting || Boolean(error)}
            variant="outlined"
            onClick={cancel}
            disabled={busy}
          >
            {deleting ? 'Keep feeder' : 'Cancel'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
