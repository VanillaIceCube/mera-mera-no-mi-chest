import { useEffect, useRef, useState } from 'react';
import { Alert, Button, TextField } from '@mui/material';
import EditOutlined from '@mui/icons-material/EditOutlined';
import EastRounded from '@mui/icons-material/EastRounded';
import RestaurantRounded from '@mui/icons-material/RestaurantRounded';
import PairFeeder from '../../components/app/PairFeeder';
import useFeederList from '../../hooks/feeders/useFeederList';
import { deleteFeeder, saveFeeder, sendCommand } from '../../services/feeders/feederClient';
import styles from './HomePage.module.css';

const snackTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

export default function HomePage() {
  const { feeders, setFeeders, status, retry } = useFeederList();
  const [feeder] = feeders;
  const [mode, setMode] = useState('home');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const requestRef = useRef(null);
  useEffect(() => () => requestRef.current?.abort(), []);

  function open(view) {
    setMode(view);
    setError('');
    setConfirmed(false);
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const name = new FormData(event.currentTarget).get('name')?.trim();
    if (mode !== 'delete' && !name) {
      setError('Enter a feeder name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'delete') {
        await deleteFeeder(feeder.id);
        setFeeders([]);
      } else {
        const saved = await saveFeeder({ id: feeder?.id, name });
        setFeeders([saved]);
      }
      open('home');
    } catch (reason) {
      setError(reason.message || 'Could not save the feeder.');
    } finally {
      setBusy(false);
    }
  }

  async function dispense() {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);
    setConfirmed(false);
    setError('');
    try {
      const receipt = await sendCommand(feeder.id, 'dispense', controller.signal);
      setFeeders([{ ...feeder, last_snack_at: receipt.last_snack_at }]);
      setConfirmed(true);
    } catch (reason) {
      setError(reason.message || 'Could not confirm the request.');
    } finally {
      setBusy(false);
      requestRef.current = null;
    }
  }

  return (
    <main className={styles.canvas}>
      <div className={styles.page}>
        <h1 className="galley-brand">
          Sabo’s <em>Galley</em>
        </h1>
        {status === 'loading' && <p role="status">Loading feeder…</p>}
        {status === 'failed' && (
          <Alert severity="error" action={<Button onClick={retry}>Retry</Button>}>
            Could not load your feeder.
          </Alert>
        )}
        {status === 'ready' && !feeder && mode === 'home' && (
          <button type="button" className={styles.action} onClick={() => open('edit')}>
            Set up your feeder <EastRounded fontSize="small" />
          </button>
        )}
        {(mode === 'edit' || mode === 'delete') && (
          <form className={styles.setup} onSubmit={save}>
            {mode === 'delete' ? (
              <>
                <h2>Delete {feeder.name}?</h2>
                <p>This removes your pairing and the last confirmed request time.</p>
                <Button type="submit" color="error" variant="contained" disabled={busy}>
                  Delete feeder
                </Button>
              </>
            ) : (
              <>
                <h2>{feeder ? 'Edit feeder' : 'Set up your feeder'}</h2>
                <TextField
                  autoFocus
                  label="Feeder name"
                  name="name"
                  placeholder="Kitchen"
                  required
                  defaultValue={feeder?.name}
                  disabled={busy}
                  slotProps={{ htmlInput: { maxLength: 48 } }}
                  onChange={() => setError('')}
                />
                <button className={styles.action} disabled={busy} type="submit">
                  {busy ? 'Saving…' : 'Save feeder'} <EastRounded fontSize="small" />
                </button>
              </>
            )}
            <div className={styles.row}>
              <Button disabled={busy} onClick={() => open('home')}>
                Cancel
              </Button>
              {feeder && mode === 'edit' && (
                <Button disabled={busy} onClick={() => open('delete')}>
                  Delete feeder
                </Button>
              )}
            </div>
          </form>
        )}
        {feeder && (mode === 'home' || mode === 'pair') && (
          <>
            <div className={styles.row}>
              <Button
                className={styles.name}
                disabled={busy}
                aria-label={`Edit ${feeder.name}`}
                onClick={() => open('edit')}
                endIcon={<EditOutlined />}
              >
                {feeder.name}
              </Button>
              <Button disabled={busy} onClick={() => open('pair')}>
                {feeder.paired ? 'Manage pairing' : 'Pair feeder'}
              </Button>
            </div>
            <button
              type="button"
              className={styles.action}
              disabled={busy || !feeder.paired}
              onClick={dispense}
            >
              <RestaurantRounded fontSize="small" />
              {busy ? 'Waiting for Nano…' : 'Dispense snack'}
              <EastRounded fontSize="small" />
            </button>
            <div role="status">{confirmed && <p>Nano confirmed the request.</p>}</div>
            <p className={styles.note}>
              {feeder.paired
                ? 'The Nano confirms receipt. Motor control is still in development.'
                : 'Pair your feeder before sending a snack request.'}
            </p>
            <div className={styles.status}>
              <strong>Last confirmed request</strong>
              <span>
                {feeder.last_snack_at
                  ? snackTime.format(new Date(feeder.last_snack_at))
                  : 'None yet'}
              </span>
            </div>
            {mode === 'pair' && (
              <PairFeeder
                feeder={feeder}
                onPaired={() => setFeeders([{ ...feeder, paired: true }])}
                onClose={() => open('home')}
              />
            )}
          </>
        )}
        {error && <Alert severity="error">{error}</Alert>}
      </div>
    </main>
  );
}
