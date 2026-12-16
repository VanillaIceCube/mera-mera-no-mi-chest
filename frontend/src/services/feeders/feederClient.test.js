import { apiFetch } from '../http/requestClient';
import { deleteFeeder, pairFeeder, sendCommand, listFeeders, saveFeeder } from './feederClient';

vi.mock('../http/requestClient', () => ({ apiFetch: vi.fn() }));

beforeEach(() => apiFetch.mockReset());

const porch = { name: 'Porch' };

test('lists feeders and forwards the caller’s abort signal', async () => {
  const { signal } = new AbortController();
  const feeders = [{ id: 2, name: 'Porch', last_snack_at: null }];
  apiFetch.mockResolvedValueOnce(Response.json(feeders));
  await expect(listFeeders(signal)).resolves.toEqual(feeders);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/', { signal });
});

test('rejects a failed list request instead of treating it as an empty list', async () => {
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(listFeeders()).rejects.toThrow('Could not load your feeders.');
});

test('posts only the feeder name and returns the created feeder', async () => {
  const feeder = { id: 2, name: 'Porch' };
  apiFetch.mockResolvedValueOnce(Response.json(feeder, { status: 201 }));
  await expect(saveFeeder(porch)).resolves.toEqual(feeder);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Porch' }),
  });
});

test('surfaces the server’s name validation error', async () => {
  const message = 'You already have a feeder. Edit it or delete it first.';
  apiFetch.mockResolvedValueOnce(Response.json({ name: [message] }, { status: 400 }));
  await expect(saveFeeder(porch)).rejects.toThrow(message);
});

test('edits only the name', async () => {
  apiFetch.mockResolvedValueOnce(Response.json(porch));
  await expect(saveFeeder({ id: 4, ...porch })).resolves.toEqual(porch);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/4/', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(porch),
  });
});

test('deletes the selected feeder and reports failed deletes', async () => {
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await deleteFeeder(7);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/7/', { method: 'DELETE' });
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await expect(deleteFeeder(7)).rejects.toThrow('Couldn’t delete this feeder.');
});

test.each(['{}', 'Service unavailable'])(
  'handles an unstructured save error (%s)',
  async (body) => {
    apiFetch.mockResolvedValueOnce(new Response(body, { status: 503 }));
    await expect(saveFeeder(porch)).rejects.toThrow('Couldn’t save this feeder.');
  },
);

test('saves the feeder token over HTTPS without expecting it back', async () => {
  vi.stubGlobal('isSecureContext', true);
  try {
    apiFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await pairFeeder(7, 'local test token', true);
    expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/7/pair/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'local test token', rotate: true }),
    });
    vi.stubGlobal('isSecureContext', false);
    await expect(pairFeeder(7, 'local test token', false)).rejects.toThrow('HTTPS');
    expect(apiFetch).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});

test.each(['blink', 'dispense'])(
  'posts %s once and reads only its matching receipt',
  async (kind) => {
    const receipt = { id: 'one', status: 'acknowledged' };
    apiFetch
      .mockResolvedValueOnce(Response.json({ id: 'one' }, { status: 202 }))
      .mockResolvedValueOnce(Response.json({ id: 'one', status: 'pending' }))
      .mockResolvedValueOnce(Response.json(receipt));
    await expect(sendCommand(7, kind, new AbortController().signal)).resolves.toEqual(receipt);
    const path = `/api/feeders/7/${kind}/`;
    expect(apiFetch.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
      [path, 'POST'],
      [path, undefined],
      [path, undefined],
    ]);
  },
);

test.each([
  [
    { id: 'two', status: 'acknowledged' },
    { message: expect.stringContaining('no longer current') },
  ],
  [{ id: 'one', status: 'timed_out' }, { name: 'TimeoutError' }],
])('rejects an unrelated or expired reply %o', async (reply, error) => {
  apiFetch
    .mockResolvedValueOnce(Response.json({ id: 'one' }, { status: 202 }))
    .mockResolvedValueOnce(Response.json(reply));
  await expect(sendCommand(7, 'blink', new AbortController().signal)).rejects.toMatchObject(error);
});
