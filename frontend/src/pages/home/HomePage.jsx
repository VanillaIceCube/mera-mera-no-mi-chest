import { useEffect, useRef, useState } from 'react';
import EastRounded from '@mui/icons-material/EastRounded';
import RestaurantRounded from '@mui/icons-material/RestaurantRounded';
import { dispenseDemoSnack, listFeeders } from '../../services/feeders/feederClient';
import styles from './HomePage.module.css';

const clock = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

export default function HomePage({ initialFeederId, onOpenDrawer }) {
  const [feeders, setFeeders] = useState([]);
  const [selectedId, setSelectedId] = useState(initialFeederId);
  const [loadState, setLoadState] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sendingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    listFeeders(controller.signal)
      .then((units) => {
        if (controller.signal.aborted) return;
        setFeeders(units);
        setLoadState('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState('failed');
      });
    return () => controller.abort();
  }, [attempt]);

  const selected = feeders.find((feeder) => feeder.id === selectedId) || feeders[0];
  async function dispense() {
    if (!selected || sendingRef.current) return;
    sendingRef.current = true;
    setBusy(true);
    setError('');
    try {
      // Keep the simulated dispense visible and absorb a second tap on fast local connections.
      const [updated] = await Promise.all([
        dispenseDemoSnack(selected.id),
        new Promise((resolve) => window.setTimeout(resolve, 800)),
      ]);
      setFeeders((units) => units.map((unit) => (unit.id === updated.id ? updated : unit)));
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
        <header className={styles.intro}>
          <p className={styles.eyebrow}>Richard’s dog feeder</p>
          <h1>
            Sabo’s <em>Galley</em>
          </h1>
        </header>
        {loadState === 'loading' && <p role="status">Loading feeders…</p>}
        {loadState === 'failed' && (
          <div role="alert">
            <p>Could not load your feeders.</p>
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                setLoadState('loading');
                setAttempt((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}
        {loadState === 'ready' &&
          (selected ? (
            <>
              <fieldset disabled={busy} className={styles.units}>
                <legend>Choose a feeder</legend>
                <div className={styles.choices}>
                  {feeders.map((unit) => (
                    <label key={unit.id}>
                      <input
                        type="radio"
                        name="feeder"
                        checked={selected.id === unit.id}
                        onChange={() => {
                          setSelectedId(unit.id);
                          setError('');
                        }}
                      />
                      <span>{unit.name}</span>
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
                <span>
                  {busy
                    ? 'Snack in progress…'
                    : selected.last_demo_snack
                      ? 'Last snack · ' + clock.format(new Date(selected.last_demo_snack))
                      : 'No snacks yet'}
                </span>
              </div>
              {error && <p role="alert">{error}</p>}
            </>
          ) : (
            <section className={styles.empty}>
              <h2>Add your first feeder</h2>
              <p>Give your feeder a name to get started.</p>
              <button className={styles.action} type="button" onClick={onOpenDrawer}>
                Open feeder drawer <EastRounded fontSize="small" />
              </button>
            </section>
          ))}
      </div>
    </main>
  );
}
