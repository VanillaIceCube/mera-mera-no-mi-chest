import { useEffect, useRef, useState } from 'react';
import { Button } from '@mui/material';
import EditFeeder from '../../components/app/EditFeeder';
import RequestStatus from '../../components/app/RequestStatus';
import EditOutlined from '@mui/icons-material/EditOutlined';
import EastRounded from '@mui/icons-material/EastRounded';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import MemoryOutlined from '@mui/icons-material/MemoryOutlined';
import RestaurantRounded from '@mui/icons-material/RestaurantRounded';
import WifiOffOutlined from '@mui/icons-material/WifiOffOutlined';
import PairFeeder from '../../components/app/PairFeeder';
import useFeederList from '../../hooks/feeders/useFeederList';
import { sendCommand } from '../../services/feeders/feederClient';
import { useSnackbar } from '../../components/app-core/AppSnackbar';
import { useSessionGuard } from '../../hooks/authentication/useSession';
import GalleyPage from '../../components/app/GalleyPage';
import styles from './HomePage.module.css';

const snackTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

function NanoConnection({ name, status, error, busy, onTest }) {
  const blinkFailed = error?.kind === 'blink';
  let testLabel = 'Test LED';
  if (blinkFailed) testLabel = 'Retry LED test';
  else if (status === 'Testing…') testLabel = 'Testing…';
  else if (status === 'Verified') testLabel = 'Test again';

  return (
    <section className={styles.connection} aria-label="Nano connection" data-error={Boolean(error)}>
      <div className={styles.board}>
        <MemoryOutlined fontSize="small" />
        <strong>Nano ESP32</strong>
        <span role="status">
          {error?.timedOut && <WifiOffOutlined fontSize="inherit" />}
          {error?.timedOut ? 'No reply' : status}
        </span>
      </div>
      {error ? (
        <p role="alert">
          <strong>{error.message}</strong>
          {!blinkFailed && 'Check the bowl before sending another snack.'}
        </p>
      ) : status === 'Verified' ? (
        <p>{name} confirmed one blink. No snack was dispensed.</p>
      ) : (
        <p>
          Check the feeder ID and token in <code>secrets.h</code>. Then upload the sketch to your
          Nano and test the LED.
        </p>
      )}
      <Button
        variant="contained"
        fullWidth
        startIcon={<LightbulbOutlined />}
        disabled={busy}
        onClick={onTest}
      >
        {testLabel}
      </Button>
    </section>
  );
}

export default function HomePage() {
  const { feeders, setFeeders, status, retry } = useFeederList();
  const [feeder] = feeders;
  const [mode, setMode] = useState('home');
  const [pending, setPending] = useState('');
  const busy = Boolean(pending);
  const [ledStatus, setLedStatus] = useState('Untested');
  const [error, setError] = useState(null);
  const { showSnackbar, hideSnackbar } = useSnackbar();
  const isCurrentSession = useSessionGuard();
  const requestRef = useRef(null);
  useEffect(() => () => requestRef.current?.abort(), []);

  function open(view) {
    setMode(view);
    setError(null);
    hideSnackbar();
  }

  async function runCommand(kind) {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setPending(kind);
    if (kind === 'blink') setLedStatus('Testing…');
    hideSnackbar();
    setError(null);
    try {
      const receipt = await sendCommand(feeder.id, kind, controller.signal);
      if (!isCurrentSession()) return;
      if (kind === 'blink') {
        setLedStatus('Verified');
      } else {
        setFeeders([{ ...feeder, last_snack_at: receipt.last_snack_at }]);
        showSnackbar('success', 'Snack request confirmed.');
      }
    } catch (reason) {
      const timedOut = reason.name === 'TimeoutError';
      const action = kind === 'blink' ? 'LED test' : 'Snack request';
      const message = timedOut
        ? `${action} timed out.`
        : reason.message || 'Could not confirm the request.';
      setLedStatus('Unverified');
      setError({ kind, timedOut, message });
    } finally {
      setPending('');
      requestRef.current = null;
    }
  }

  return (
    <GalleyPage>
      {status === 'loading' && <RequestStatus>Loading your feeder…</RequestStatus>}
      {status === 'failed' && (
        <RequestStatus onRetry={retry}>Couldn’t load your feeder.</RequestStatus>
      )}
      {status === 'ready' && !feeder && (
        <Button
          variant="raised"
          sx={{ mt: 3.5 }}
          endIcon={<EastRounded />}
          onClick={() => open('edit')}
        >
          Set up your feeder
        </Button>
      )}
      {mode === 'edit' && (
        <EditFeeder
          feeder={feeder}
          onClose={() => open('home')}
          onSaved={(saved) => {
            if (!isCurrentSession()) return;
            setFeeders(saved ? [saved] : []);
            if (!saved) setLedStatus('Untested');
            open('home');
            if (!saved) showSnackbar('success', 'Feeder deleted.');
            else if (!feeder) showSnackbar('success', 'Feeder created.');
            else if (saved.name !== feeder.name) showSnackbar('success', 'Feeder renamed.');
          }}
        />
      )}
      {feeder && (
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
          {feeder.paired && (
            <NanoConnection
              name={feeder.name}
              status={ledStatus}
              error={error}
              busy={busy}
              onTest={() => runCommand('blink')}
            />
          )}
          <Button
            variant="outlined"
            fullWidth
            startIcon={<RestaurantRounded />}
            endIcon={!busy && feeder.paired ? <EastRounded /> : null}
            disabled={busy || !feeder.paired}
            onClick={() => runCommand('dispense')}
          >
            {pending === 'dispense' ? 'Waiting for Nano…' : 'Dispense snack'}
          </Button>
          {!feeder.paired && (
            <p className={styles.note}>Pair your feeder before sending a snack request.</p>
          )}
          <div className={styles.status}>
            <strong>Last confirmed request</strong>
            <span>
              {feeder.last_snack_at ? snackTime.format(new Date(feeder.last_snack_at)) : 'None yet'}
            </span>
          </div>
          {mode === 'pair' && (
            <PairFeeder
              feeder={feeder}
              onPaired={() => {
                if (!isCurrentSession()) return;
                setFeeders([{ ...feeder, paired: true }]);
                setLedStatus('Untested');
                open('home');
                showSnackbar(
                  'success',
                  feeder.paired ? 'Feeder token replaced.' : 'Feeder token saved.',
                );
              }}
              onClose={() => open('home')}
            />
          )}
        </>
      )}
    </GalleyPage>
  );
}
