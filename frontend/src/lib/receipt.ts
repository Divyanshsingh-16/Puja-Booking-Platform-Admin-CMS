import { API_URL, getAccessToken } from './api';

/**
 * Fetches the receipt HTML with the bearer token and opens it in a new tab.
 * A plain link cannot carry the Authorization header, hence this helper.
 */
export async function openReceipt(paymentId: string): Promise<void> {
  const token = getAccessToken();
  const res = await fetch(`${API_URL}/payments/${paymentId}/receipt`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Could not load the receipt');
  const html = await res.text();
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
