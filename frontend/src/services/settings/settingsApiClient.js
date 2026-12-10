import { apiFetch } from '../http/requestClient';

export async function getSettings(signal) {
  const response = await apiFetch('/api/settings/', { signal });
  if (!response.ok) throw new Error('Could not load settings.');
  const settings = await response.json();
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new Error('Invalid settings response.');
  }
  return settings;
}
