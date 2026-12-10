import { act, renderHook, waitFor } from '@testing-library/react';
import { listFeeders } from '../../services/feeders/feederClient';
import useFeederList from './useFeederList';

vi.mock('../../services/feeders/feederClient', () => ({ listFeeders: vi.fn() }));

test('distinguishes a failed request from a successful empty list on retry', async () => {
  listFeeders.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce([]);
  const { result } = renderHook(useFeederList);
  await waitFor(() => expect(result.current.status).toBe('failed'));

  act(() => result.current.retry());
  expect(result.current.status).toBe('loading');
  await waitFor(() => expect(result.current.status).toBe('ready'));
  expect(result.current.feeders).toEqual([]);
});

test('cancels a pending request when the list closes', () => {
  listFeeders.mockReturnValueOnce(Promise.withResolvers().promise);
  const { unmount } = renderHook(useFeederList);
  const [signal] = listFeeders.mock.lastCall;
  expect(signal.aborted).toBe(false);
  unmount();
  expect(signal.aborted).toBe(true);
});
