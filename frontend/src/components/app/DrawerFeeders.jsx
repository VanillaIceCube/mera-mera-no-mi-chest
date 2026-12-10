import { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import { useSessionGuard } from '../../hooks/authentication/useSession';
import useFeederList from '../../hooks/feeders/useFeederList';
import { deleteFeeder, saveFeeder } from '../../services/feeders/feederClient';
import styles from './DrawerFeeders.module.css';

export default function DrawerFeeders({ onSelectFeeder }) {
  const { feeders, status, retry } = useFeederList();
  const [dialog, setDialog] = useState(null);

  return (
    <>
      {status === 'loading' && (
        <Typography role="status" variant="body2" sx={{ px: 2 }}>
          Loading feeders…
        </Typography>
      )}
      {status === 'failed' && (
        <Alert severity="error" action={<Button onClick={retry}>Retry</Button>}>
          Could not load your feeders.
        </Alert>
      )}
      {feeders.map((feeder) => (
        <Box key={feeder.id} sx={{ display: 'flex', alignItems: 'center' }}>
          <ListItemButton
            sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
            onClick={() => onSelectFeeder(feeder)}
          >
            <ListItemText primary={feeder.name} />
          </ListItemButton>
          <IconButton
            aria-label={`Edit ${feeder.name}`}
            onClick={() => setDialog({ action: 'edit', feeder })}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            aria-label={`Delete ${feeder.name}`}
            onClick={() => setDialog({ action: 'delete', feeder })}
          >
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}
      <ListItemButton onClick={() => setDialog({ action: 'add' })}>
        <ListItemIcon sx={{ minWidth: 38 }}>
          <AddIcon />
        </ListItemIcon>
        <ListItemText primary="Add feeder" />
      </ListItemButton>
      <FeederDialog
        dialog={dialog}
        onClose={() => setDialog(null)}
        onSelectFeeder={onSelectFeeder}
      />
    </>
  );
}

function FeederDialog({ dialog, onClose, onSelectFeeder }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submittingRef = useRef(false);
  const isCurrentSession = useSessionGuard();
  const feeder = dialog?.feeder;
  const deleting = dialog?.action === 'delete';
  const formTitle = feeder ? 'Edit feeder' : 'Add feeder';
  const submitLabel = deleting ? 'Delete feeder' : 'Save feeder';
  const pendingLabel = deleting ? 'Deleting…' : 'Saving…';

  function close() {
    if (submittingRef.current) return;
    setError('');
    onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    const form = new FormData(event.currentTarget);
    const name = form.get('name')?.trim();
    const connectionUrl = form.get('connectionUrl')?.trim();
    if (!deleting && !name) {
      setError('Enter a feeder name.');
      return;
    }
    if (!deleting && !/^https?:\/\//i.test(connectionUrl)) {
      setError('Enter a feeder URL starting with http:// or https://.');
      return;
    }

    submittingRef.current = true;
    setSaving(true);
    setError('');
    try {
      let selected = null;
      if (deleting) {
        await deleteFeeder(feeder.id);
      } else {
        selected = await saveFeeder({ id: feeder?.id, name, connectionUrl });
      }
      if (isCurrentSession()) {
        onClose();
        onSelectFeeder(selected);
      }
    } catch (reason) {
      if (isCurrentSession()) setError(reason.message || 'Could not complete the request.');
    } finally {
      submittingRef.current = false;
      if (isCurrentSession()) setSaving(false);
    }
  }

  return (
    <Dialog
      open={Boolean(dialog)}
      onClose={close}
      aria-labelledby="feeder-dialog-title"
      slotProps={{ paper: { className: styles.paper } }}
      fullWidth
      maxWidth="xs"
    >
      <Box component="form" onSubmit={submit} onChange={() => setError('')}>
        <DialogTitle className={styles.title} id="feeder-dialog-title">
          {deleting ? `Delete ${feeder.name}?` : formTitle}
        </DialogTitle>
        <DialogContent className={styles.content}>
          {deleting ? (
            <DialogContentText>
              This removes the feeder and its last snack time from your account.
            </DialogContentText>
          ) : (
            <>
              <label className={styles.field}>
                Feeder name
                <input
                  name="name"
                  placeholder="Kitchen"
                  autoFocus
                  required
                  defaultValue={feeder?.name}
                  disabled={saving}
                  maxLength={48}
                />
              </label>
              <label className={styles.field}>
                Feeder URL
                <input
                  name="connectionUrl"
                  type="url"
                  placeholder="http://kitchen-feeder.local"
                  aria-describedby="feeder-url-hint"
                  required
                  defaultValue={feeder?.connection_url}
                  disabled={saving}
                  maxLength={500}
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </label>
              <p id="feeder-url-hint" className={styles.hint}>
                Use the feeder’s local network address.
              </p>
            </>
          )}
          {error && <Alert severity="error">{error}</Alert>}
        </DialogContent>
        <DialogActions className={styles.actions} disableSpacing>
          <Button className={styles.cancel} autoFocus={deleting} disabled={saving} onClick={close}>
            Cancel
          </Button>
          <Button
            className={styles.save}
            variant="contained"
            color={deleting ? 'error' : 'primary'}
            type="submit"
            disabled={saving}
          >
            {saving ? pendingLabel : submitLabel}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
