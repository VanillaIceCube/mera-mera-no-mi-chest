import { getResponseErrorMessage } from '../http/apiResponse';
import { apiFetch } from '../http/requestClient';

export async function listFeeders(signal) {
  const response = await apiFetch('/api/feeders/', { signal });
  if (!response.ok) throw new Error('Could not load your feeders.');
  return response.json();
}

export async function saveFeeder({ id, name }) {
  const creating = id == null;
  const url = creating ? '/api/feeders/' : `/api/feeders/${id}/`;
  const response = await apiFetch(url, {
    method: creating ? 'POST' : 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    throw new Error(
      await getResponseErrorMessage(
        response,
        creating ? 'Couldn’t save this feeder.' : 'Couldn’t save the new name.',
      ),
    );
  }
  return response.json();
}

export async function deleteFeeder(id) {
  const response = await apiFetch(`/api/feeders/${id}/`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Couldn’t delete this feeder.');
}

export async function pairFeeder(id, token, rotate) {
  if (!window.isSecureContext) throw new Error('Pairing requires HTTPS.');
  const response = await apiFetch(`/api/feeders/${id}/pair/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: token, rotate }),
  });
  if (!response.ok) {
    throw new Error(
      await getResponseErrorMessage(
        response,
        rotate ? 'Couldn’t replace the token.' : 'Couldn’t pair your feeder.',
      ),
    );
  }
}

export async function sendCommand(id, kind, cancel) {
  const signal = AbortSignal.any([cancel, AbortSignal.timeout(22000)]);
  const url = `/api/feeders/${id}/${kind}/`;
  const response = await apiFetch(url, { method: 'POST', signal });
  if (!response.ok) {
    throw new Error(await getResponseErrorMessage(response, 'Could not start the command.'));
  }
  const command = await response.json();
  // A lost reply is ambiguous. Only repeat the status read, never the command.
  while (true) {
    await new Promise((resolve) => window.setTimeout(resolve, 750));
    signal.throwIfAborted();
    const check = await apiFetch(url, { signal });
    if (!check.ok) throw new Error('Could not check the Nano response.');
    const result = await check.json();
    if (!command.id || result.id !== command.id) {
      throw new Error('This request is no longer current. Check the feeder before retrying.');
    }
    if (result.status === 'acknowledged') return result;
    if (result.status === 'timed_out') {
      throw new DOMException('No reply from the Nano.', 'TimeoutError');
    }
  }
}
