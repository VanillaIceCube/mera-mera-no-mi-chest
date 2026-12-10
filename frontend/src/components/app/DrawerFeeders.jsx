import { useEffect, useRef, useState } from 'react';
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
import {
  addFeeder,
  deleteFeeder,
  listFeeders,
  updateFeeder,
} from '../../services/feeders/feederClient';
import { useSessionGuard } from '../../hooks/authentication/useSession';
import styles from './DrawerFeeders.module.css';

export default function DrawerFeeders({ onAdded }) {
  const [feeders, setFeeders] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submittingRef = useRef(false);
  const currentSession = useSessionGuard();

  useEffect(() => {
    const controller = new AbortController();
    listFeeders(controller.signal)
      .then((units) => {
        if (!controller.signal.aborted) setFeeders(units);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  function openDialog(action, feeder) {
    setDialog({ action, feeder });
    setName(feeder?.name || '');
    setAddress(feeder?.connection_url || '');
    setError('');
  }

  const deleting = dialog?.action === 'delete';
  const editing = dialog?.action === 'edit';
  const title = deleting ? `Delete ${dialog.feeder.name}?` : editing ? 'Edit feeder' : 'Add feeder';

  async function submit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!deleting && !name.trim()) {
      setError('Enter a feeder name.');
      return;
    }
    if (!deleting && !/^https?:\/\//i.test(address.trim())) {
      setError('Enter a feeder URL starting with http:// or https://.');
      return;
    }
    submittingRef.current = true;
    setSaving(true);
    setError('');
    try {
      let selected = null;
      if (deleting) {
        await deleteFeeder(dialog.feeder.id);
      } else if (editing) {
        selected = await updateFeeder(dialog.feeder.id, name.trim(), address.trim());
      } else {
        selected = await addFeeder(name.trim(), address.trim());
      }
      if (currentSession()) {
        setDialog(null);
        onAdded(selected);
      }
    } catch (reason) {
      if (currentSession()) setError(reason.message || 'Could not complete the request.');
    } finally {
      submittingRef.current = false;
      if (currentSession()) setSaving(false);
    }
  }

  return (
    <>
      {loadFailed ? (
        <Alert
          severity="error"
          action={
            <Button
              onClick={() => {
                setLoadFailed(false);
                setAttempt((previous) => previous + 1);
              }}
            >
              Retry
            </Button>
          }
        >
          Could not load your feeders.
        </Alert>
      ) : feeders === null ? (
        <Typography role="status" variant="body2" sx={{ px: 2 }}>
          Loading feeders…
        </Typography>
      ) : (
        feeders.map((feeder) => (
          <Box key={feeder.id} sx={{ display: 'flex', alignItems: 'center' }}>
            <ListItemButton
              sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
              onClick={() => onAdded(feeder)}
            >
              <ListItemText primary={feeder.name} />
            </ListItemButton>
            <IconButton
              aria-label={`Edit ${feeder.name}`}
              onClick={() => openDialog('edit', feeder)}
            >
              <EditIcon />
            </IconButton>
            <IconButton
              aria-label={`Delete ${feeder.name}`}
              onClick={() => openDialog('delete', feeder)}
            >
              <DeleteIcon />
            </IconButton>
          </Box>
        ))
      )}
      <ListItemButton onClick={() => openDialog('add')}>
        <ListItemIcon sx={{ minWidth: 38 }}>
          <AddIcon />
        </ListItemIcon>
        <ListItemText primary="Add feeder" />
      </ListItemButton>

      <Dialog
        open={Boolean(dialog)}
        onClose={() => {
          if (!saving) setDialog(null);
        }}
        aria-labelledby="feeder-dialog-title"
        slotProps={{ paper: { className: styles.paper } }}
        fullWidth
        maxWidth="xs"
      >
        <Box component="form" onSubmit={submit}>
          <DialogTitle className={styles.title} id="feeder-dialog-title">
            {title}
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
                    placeholder="Kitchen"
                    autoFocus
                    required
                    value={name}
                    disabled={saving}
                    maxLength={48}
                    onChange={(event) => {
                      setName(event.target.value);
                      setError('');
                    }}
                  />
                </label>
                <label className={styles.field}>
                  Feeder URL
                  <input
                    type="url"
                    placeholder="http://kitchen-feeder.local"
                    aria-describedby="feeder-url-hint"
                    required
                    value={address}
                    disabled={saving}
                    maxLength={500}
                    autoCapitalize="none"
                    spellCheck={false}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      setError('');
                    }}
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
            <Button
              className={styles.cancel}
              autoFocus={deleting}
              disabled={saving}
              onClick={() => setDialog(null)}
            >
              Cancel
            </Button>
            <Button
              className={styles.save}
              variant="contained"
              color={deleting ? 'error' : 'primary'}
              type="submit"
              disabled={saving}
            >
              {saving
                ? deleting
                  ? 'Deleting…'
                  : 'Saving…'
                : deleting
                  ? 'Delete feeder'
                  : 'Save feeder'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}
