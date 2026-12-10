import { apiFetch } from '../http/requestClient';
import { getSettings } from './settingsApiClient';

vi.mock('../http/requestClient', () => ({ apiFetch: vi.fn() }));

test('loads the account settings object', async () => {
  const { signal } = new AbortController();
  apiFetch.mockResolvedValueOnce(Response.json({}));
  await expect(getSettings(signal)).resolves.toEqual({});
  expect(apiFetch).toHaveBeenCalledWith('/api/settings/', { signal });
});

test('surfaces failed and malformed responses', async () => {
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(getSettings()).rejects.toThrow('Could not load settings.');
  apiFetch.mockResolvedValueOnce(Response.json([]));
  await expect(getSettings()).rejects.toThrow('Invalid settings response.');
});

test('rejects a successful response containing JSON null', async () => {
  apiFetch.mockResolvedValueOnce(Response.json(null));
  await expect(getSettings()).rejects.toThrow('Invalid settings response.');
});
