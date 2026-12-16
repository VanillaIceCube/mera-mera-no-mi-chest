import { useRef, useState } from 'react';
import { Button, IconButton } from '@mui/material';
import FeederDialog, { FeederActions } from './FeederDialog';
import ContentCopyOutlined from '@mui/icons-material/ContentCopyOutlined';
import Refresh from '@mui/icons-material/Refresh';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import { pairFeeder } from '../../services/feeders/feederClient';
import AppSnackbar from '../app-core/AppSnackbar';
import styles from './PairFeeder.module.css';

function generateToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
}

export default function PairFeeder({ feeder, onPaired, onClose }) {
  const [token, setToken] = useState(() => (feeder.paired ? '' : generateToken()));
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  function changeToken(value) {
    setToken(value);
    setNotice(null);
    setError('');
  }

  async function copy(value, label) {
    setNotice(null);
    try {
      await navigator.clipboard.writeText(value);
      setNotice({ severity: 'success', message: `${label} copied.` });
    } catch {
      if (label === 'Token') {
        setVisible(true);
        inputRef.current?.select();
      }
      setNotice({
        severity: 'warning',
        message: label === 'Token' ? 'Copy the token manually.' : 'Copy the feeder ID manually.',
      });
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setNotice(null);
    setBusy(true);
    try {
      await pairFeeder(feeder.id, token, feeder.paired);
      onPaired();
    } catch (reason) {
      setError(reason.message || 'Could not save the token.');
      setBusy(false);
    }
  }

  return (
    <FeederDialog
      title={feeder.paired ? 'Manage pairing' : 'Pair feeder'}
      descriptionId={feeder.paired ? 'token-warning' : undefined}
      detail={feeder.name}
      busy={busy}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        {feeder.paired && (
          <p className={styles.warning} id="token-warning">
            Replacing the token disconnects the Nano until you upload the updated sketch.
          </p>
        )}
        <div className={styles.row}>
          <strong>Feeder ID</strong>
          <span className={styles.id}>{feeder.id}</span>
          <IconButton
            aria-label="Copy feeder ID"
            onClick={() => copy(String(feeder.id), 'Feeder ID')}
          >
            <ContentCopyOutlined fontSize="small" />
          </IconButton>
        </div>
        <div className={styles.row}>
          <label htmlFor="feeder-token">Feeder Token</label>
          <Button
            disabled={busy}
            startIcon={<Refresh />}
            onClick={() => {
              changeToken(generateToken());
              setVisible(true);
            }}
          >
            Generate
          </Button>
        </div>
        <div className={styles.field}>
          <input
            id="feeder-token"
            type={visible ? 'text' : 'password'}
            ref={inputRef}
            value={token}
            minLength={12}
            maxLength={128}
            placeholder="12+ characters"
            required
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
            disabled={busy}
            onChange={(event) => changeToken(event.target.value)}
          />
          <IconButton
            aria-label={visible ? 'Hide token' : 'Show token'}
            disabled={busy}
            onClick={() => setVisible(!visible)}
          >
            {visible ? (
              <VisibilityOffOutlined fontSize="small" />
            ) : (
              <VisibilityOutlined fontSize="small" />
            )}
          </IconButton>
          <IconButton
            aria-label="Copy token"
            disabled={!token || busy}
            onClick={() => copy(token, 'Token')}
          >
            <ContentCopyOutlined fontSize="small" />
          </IconButton>
        </div>
        <p className={styles.help}>
          {feeder.paired ? (
            <>
              Copy the new token into <code>secrets.h</code> first.
            </>
          ) : (
            <>
              Copy the feeder ID and token into <code>secrets.h</code> before saving. Then upload
              the sketch to your Nano.
            </>
          )}
        </p>
        <FeederActions
          action={feeder.paired ? 'Replace token' : 'Save token'}
          busy={busy}
          error={error}
          disabled={!token}
          onCancel={onClose}
        />
      </form>
      {notice && (
        <AppSnackbar
          key={notice.message}
          open
          severity={notice.severity}
          message={notice.message}
          onClose={(_, reason) => {
            if (reason !== 'clickaway') setNotice(null);
          }}
        />
      )}
    </FeederDialog>
  );
}
