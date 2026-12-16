import { useState } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import FeederDialog, { FeederActions } from './FeederDialog';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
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
    <FeederDialog
      title={deleting ? `Delete ${feeder.name}?` : feeder ? 'Manage feeder' : 'Set up feeder'}
      descriptionId={deleting ? 'delete-description' : undefined}
      detail={feeder && `ID ${feeder.id}`}
      busy={busy}
      onClose={cancel}
      deviceAction={
        feeder &&
        !deleting && (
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
        )
      }
    >
      <form noValidate onSubmit={submit}>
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
        <FeederActions
          action={action}
          busy={busy}
          error={error}
          deleting={deleting}
          onCancel={cancel}
        />
      </form>
    </FeederDialog>
  );
}
