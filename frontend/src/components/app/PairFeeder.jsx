import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import MemoryOutlined from '@mui/icons-material/MemoryOutlined';
import { pairFeeder, sendCommand } from '../../services/feeders/feederClient';
import styles from './PairFeeder.module.css';

export default function PairFeeder({ feeder, onPaired, onClose }) {
  const [editing, setEditing] = useState(!feeder.paired);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const requestRef = useRef(null);
  useEffect(() => () => requestRef.current?.abort(), []);

  function changePassword(value) {
    setPassword(value);
    setMessage('');
    setError('');
  }

  function generate() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    changePassword(Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join(''));
    setVisible(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setMessage('Copied.');
    } catch {
      setVisible(true);
      inputRef.current.select();
      setMessage('Copy the selected password manually.');
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (editing) {
        await pairFeeder(feeder.id, password, feeder.paired);
        setPassword('');
        setVisible(false);
        setEditing(false);
        onPaired();
        setMessage('Password saved. Upload the updated sketch before testing.');
      } else {
        requestRef.current = new AbortController();
        await sendCommand(feeder.id, 'blink', requestRef.current.signal);
        setMessage(`${feeder.name} confirmed one blink.`);
      }
    } catch (reason) {
      setError(reason.message || 'Could not reach the feeder.');
    } finally {
      requestRef.current = null;
      setBusy(false);
    }
  }

  const title = feeder.paired ? 'Manage pairing' : 'Pair feeder';
  const saveLabel = feeder.paired ? 'Change password' : 'Save password';
  return (
    <Dialog
      open
      onClose={busy && editing ? undefined : onClose}
      aria-labelledby="pair-title"
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { className: styles.paper } }}
    >
      <Box component="form" onSubmit={submit}>
        <DialogTitle id="pair-title" className={styles.title}>
          {editing && feeder.paired ? 'Change password?' : title}
        </DialogTitle>
        <DialogContent className={styles.content}>
          <div className={styles.device}>
            <MemoryOutlined />
            <strong>{feeder.name}</strong> · Feeder ID {feeder.id}
          </div>
          {editing ? (
            <>
              {feeder.paired && (
                <Alert severity="warning">
                  Saving a new password disconnects the Nano until you update its sketch.
                </Alert>
              )}
              <div className={styles.field}>
                <label htmlFor="password">Feeder password</label>
                <div className={styles.controls}>
                  <input
                    id="password"
                    type={visible ? 'text' : 'password'}
                    ref={inputRef}
                    value={password}
                    minLength={12}
                    maxLength={128}
                    placeholder="12+ characters"
                    required
                    autoComplete="new-password"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={busy}
                    onChange={(event) => changePassword(event.target.value)}
                  />
                  <Button disabled={busy} onClick={() => setVisible(!visible)}>
                    {visible ? 'Hide' : 'Show'}
                  </Button>
                </div>
                <div className={styles.controls}>
                  <Button disabled={busy} onClick={generate}>
                    Generate
                  </Button>
                  <Button disabled={!password || busy} onClick={copy}>
                    Copy
                  </Button>
                </div>
              </div>
              <p className={styles.hint}>
                Use a different password from your sign-in. Copy it before saving.
              </p>
              <p>
                Put feeder ID {feeder.id} and this password in <code>secrets.h</code>, then upload
                the sketch to the Nano.
              </p>
            </>
          ) : (
            <>
              <p>Test the built-in LED without dispensing a snack.</p>
              <Button
                disabled={busy}
                onClick={() => {
                  changePassword('');
                  setEditing(true);
                }}
              >
                Change password
              </Button>
            </>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <div role="status">
            {busy ? (editing ? 'Saving…' : 'Waiting for the Nano…') : message}
          </div>
        </DialogContent>
        <DialogActions className={styles.actions} disableSpacing>
          <Button disabled={busy && editing} onClick={onClose} className={styles.cancel}>
            {editing ? 'Cancel' : 'Done'}
          </Button>
          <Button type="submit" disabled={busy} variant="contained" className={styles.save}>
            {editing ? saveLabel : 'Test LED'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
