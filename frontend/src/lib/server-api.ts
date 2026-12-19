import type { PaginationMeta } from '@pandit/shared';
import { API_URL } from './api';

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
}

/**
 * Server-component fetch helper. Public content only; failures return null so
 * pages can render a graceful error state instead of crashing.
 */
export async function serverApi<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = (await res.json()) as Envelope<T>;
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function serverApiList<T>(
  path: string,
  revalidate = 60,
): Promise<{ items: T[]; meta?: PaginationMeta } | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = (await res.json()) as Envelope<T[]>;
    return json.success ? { items: json.data, meta: json.meta } : null;
  } catch {
    return null;
  }
}
