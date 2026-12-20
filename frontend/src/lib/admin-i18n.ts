'use client';

import { useTranslations, useLocale } from 'next-intl';
import type { Locale } from '@pandit/shared';
import { translateAdminLabel } from '@/i18n/admin-labels';

/**
 * Admin-side translation helper.
 *
 * Resource configs keep human-readable English labels; the typed label
 * dictionary provides Hindi equivalents and falls back to the English label
 * when a translation is missing - the same fallback strategy as the public site.
 */
export function useAdminI18n() {
  const t = useTranslations('admin');
  const locale = useLocale() as Locale;
  const tr = (text?: string | null): string => translateAdminLabel(locale, text);
  return { t, tr };
}
