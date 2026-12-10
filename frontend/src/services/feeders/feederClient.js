import { apiFetch } from '../http/requestClient';

export async function listFeeders(signal) {
  const response = await apiFetch('/api/feeders/', { signal });
  if (!response.ok) throw new Error('Could not load your feeders.');
  return response.json();
}

async function saveFeeder(url, method, name, connectionUrl) {
  const response = await apiFetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, connection_url: connectionUrl }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.name?.[0] || body.connection_url?.[0] || 'Could not save the feeder. Try again.',
    );
  }
  return response.json();
}

export function addFeeder(name, connectionUrl) {
  return saveFeeder('/api/feeders/', 'POST', name, connectionUrl);
}

export function updateFeeder(id, name, connectionUrl) {
  return saveFeeder(`/api/feeders/${id}/`, 'PATCH', name, connectionUrl);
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
