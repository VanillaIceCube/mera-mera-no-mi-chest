import { useRef, useState } from 'react';
import EastRounded from '@mui/icons-material/EastRounded';
import RestaurantRounded from '@mui/icons-material/RestaurantRounded';
import useFeederList from '../../hooks/feeders/useFeederList';
import { dispenseDemoSnack } from '../../services/feeders/feederClient';
import styles from './HomePage.module.css';

const snackTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

function snackStatus(busy, lastSnack) {
  if (busy) return 'Snack in progress…';
  if (!lastSnack) return 'No snacks yet';
  return 'Last snack · ' + snackTime.format(new Date(lastSnack));
}

export default function HomePage({ initialFeederId, onOpenDrawer }) {
  const { feeders, setFeeders, status, retry } = useFeederList();
  const [selectedId, setSelectedId] = useState(initialFeederId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sendingRef = useRef(false);
  const selected = feeders.find((feeder) => feeder.id === selectedId) || feeders[0];

  async function dispense() {
    if (!selected || sendingRef.current) return;
    sendingRef.current = true;
    setBusy(true);
    setError('');
    try {
      // Keep a fast local response visible long enough to absorb a second tap.
      const [updated] = await Promise.all([
        dispenseDemoSnack(selected.id),
        new Promise((resolve) => window.setTimeout(resolve, 800)),
      ]);
      setFeeders((current) =>
        current.map((feeder) => (feeder.id === updated.id ? updated : feeder)),
      );
    } catch {
      setError('Could not confirm the snack. Refresh to check the last snack time.');
    } finally {
      sendingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <main className={styles.canvas}>
      <div className={styles.page}>
        <header className="galley-brand">
          <p className="eyebrow">Richard’s dog feeder</p>
          <h1 className="wordmark">
            Sabo’s <em>Galley</em>
          </h1>
        </header>
        {status === 'loading' && <p role="status">Loading feeders…</p>}
        {status === 'failed' && (
          <div role="alert">
            <p>Could not load your feeders.</p>
            <button type="button" className={styles.secondary} onClick={retry}>
              Retry
            </button>
          </div>
        )}
        {status === 'ready' && !selected && (
          <section className={styles.empty}>
            <h2>Add your first feeder</h2>
            <p>Give your feeder a name to get started.</p>
            <button className={styles.action} type="button" onClick={onOpenDrawer}>
              Open feeder drawer <EastRounded fontSize="small" />
            </button>
          </section>
        )}
        {selected && (
          <>
            <fieldset disabled={busy} className={styles.units}>
              <legend>Choose a feeder</legend>
              <div className={styles.choices}>
                {feeders.map((feeder) => (
                  <label key={feeder.id}>
                    <input
                      type="radio"
                      name="feeder"
                      checked={selected.id === feeder.id}
                      onChange={() => {
                        setSelectedId(feeder.id);
                        setError('');
                      }}
                    />
                    <span>{feeder.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className={styles.action} disabled={busy} onClick={dispense}>
              <RestaurantRounded aria-hidden="true" fontSize="small" />
              {busy ? 'Dispensing…' : 'Dispense snack'}
              <EastRounded aria-hidden="true" fontSize="small" />
            </button>
            <div className={styles.status} role="status" aria-atomic="true">
              <strong>{selected.name}</strong>
              <span>{snackStatus(busy, selected.last_demo_snack)}</span>
            </div>
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    </main>
  );
}
