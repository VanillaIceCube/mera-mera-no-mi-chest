import { useEffect, useState } from 'react';
import { listFeeders } from '../../services/feeders/feederClient';

export default function useFeederList() {
  const [feeders, setFeeders] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (status !== 'loading') return;
    const controller = new AbortController();
    listFeeders(controller.signal)
      .then((units) => {
        if (controller.signal.aborted) return;
        setFeeders(units);
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('failed');
      });
    return () => controller.abort();
  }, [status]);

  return { feeders, setFeeders, status, retry: () => setStatus('loading') };
}
