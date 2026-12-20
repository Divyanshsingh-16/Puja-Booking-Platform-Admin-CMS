import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@pandit/shared';
import { LOCALE_COOKIE } from './locale-cookie';

export { LOCALE_COOKIE };

export function normalizeLocale(value?: string | null): Locale {
  return LOCALES.includes(value as Locale) ? (value as Locale) : DEFAULT_LOCALE;
}

/** The admin panel is outside [locale] routing; it shares the public locale cookie. */
export async function getAdminLocale(): Promise<Locale> {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function getAdminMessages(locale: Locale): Promise<Record<string, unknown>> {
  // Explicit imports keep the production bundler from missing the JSON files.
  if (locale === 'hi') return (await import('../../messages/admin-hi.json')).default;
  return (await import('../../messages/admin-en.json')).default;
}
