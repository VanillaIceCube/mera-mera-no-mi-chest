import { apiFetch } from '../http/requestClient';
import { deleteFeeder, dispenseDemoSnack, listFeeders, saveFeeder } from './feederClient';

vi.mock('../http/requestClient', () => ({ apiFetch: vi.fn() }));

beforeEach(() => apiFetch.mockReset());

const porch = { name: 'Porch', connectionUrl: 'http://porch.local' };

test('lists feeders and forwards the caller’s abort signal', async () => {
  const { signal } = new AbortController();
  const feeders = [{ id: 2, name: 'Porch', last_demo_snack: null }];
  apiFetch.mockResolvedValueOnce(Response.json(feeders));
  await expect(listFeeders(signal)).resolves.toEqual(feeders);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/', { signal });
});

test('rejects a failed list request instead of treating it as an empty list', async () => {
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(listFeeders()).rejects.toThrow('Could not load your feeders.');
});

test('posts the feeder name and URL and returns the created feeder', async () => {
  const feeder = { id: 2, name: 'Porch' };
  apiFetch.mockResolvedValueOnce(Response.json(feeder, { status: 201 }));
  await expect(saveFeeder(porch)).resolves.toEqual(feeder);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Porch', connection_url: 'http://porch.local' }),
  });
});

test('surfaces the server’s name validation error', async () => {
  const message = 'You already have a feeder with this name.';
  apiFetch.mockResolvedValueOnce(Response.json({ name: [message] }, { status: 400 }));
  await expect(saveFeeder(porch)).rejects.toThrow(message);
});

test('sends edits to the selected feeder and surfaces URL errors', async () => {
  apiFetch.mockResolvedValueOnce(
    Response.json({ connection_url: ['Enter a valid URL.'] }, { status: 400 }),
  );
  await expect(saveFeeder({ id: 4, name: 'Porch', connectionUrl: 'invalid' })).rejects.toThrow(
    'Enter a valid URL.',
  );
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/4/', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Porch', connection_url: 'invalid' }),
  });
});

test('deletes the selected feeder and reports failed deletes', async () => {
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await deleteFeeder(7);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/7/', { method: 'DELETE' });
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await expect(deleteFeeder(7)).rejects.toThrow('Could not delete the feeder.');
});

test.each(['{}', 'Service unavailable'])(
  'handles an unstructured save error (%s)',
  async (body) => {
    apiFetch.mockResolvedValueOnce(new Response(body, { status: 503 }));
    await expect(saveFeeder(porch)).rejects.toThrow('Could not save the feeder. Try again.');
  },
);

test('posts the snack request to the selected feeder and returns its updated record', async () => {
  const updated = { id: 7, name: 'Kitchen', last_demo_snack: '2026-12-09T18:00:00Z' };
  apiFetch.mockResolvedValueOnce(Response.json(updated));
  await expect(dispenseDemoSnack(7)).resolves.toEqual(updated);
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith('/api/feeders/7/demo-snack/', {
    method: 'POST',
  });
});

test('rejects a failed dispense request', async () => {
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await expect(dispenseDemoSnack(7)).rejects.toThrow('Could not record the snack.');
});
