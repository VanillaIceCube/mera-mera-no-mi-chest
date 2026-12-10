import { getResponseErrorMessage } from '../http/apiResponse';
import { apiFetch } from '../http/requestClient';

export async function listFeeders(signal) {
  const response = await apiFetch('/api/feeders/', { signal });
  if (!response.ok) throw new Error('Could not load your feeders.');
  return response.json();
}

export async function saveFeeder({ id, name, connectionUrl }) {
  const creating = id == null;
  const url = creating ? '/api/feeders/' : `/api/feeders/${id}/`;
  const response = await apiFetch(url, {
    method: creating ? 'POST' : 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, connection_url: connectionUrl }),
  });
  if (!response.ok) {
    throw new Error(
      await getResponseErrorMessage(response, 'Could not save the feeder. Try again.'),
    );
  }
  return response.json();
}

export async function deleteFeeder(id) {
  const response = await apiFetch(`/api/feeders/${id}/`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Could not delete the feeder. Try again.');
}

export async function dispenseDemoSnack(id) {
  const response = await apiFetch(`/api/feeders/${id}/demo-snack/`, { method: 'POST' });
  if (!response.ok) throw new Error('Could not record the snack.');
  return response.json();
}
