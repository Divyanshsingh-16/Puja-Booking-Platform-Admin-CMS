import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Locale, PartialBilingualText } from '@pandit/shared';
import { format, parseISO } from 'date-fns';
import { enUS, hi as hiLocale } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Locale-aware content with English fallback (see shared pickTranslation). */
export function localized(text: PartialBilingualText | null | undefined, locale: string): string {
  if (!text) return '';
  const value = text[locale as Locale];
  if (value && value.trim()) return value;
  return text.en ?? '';
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(input: string | Date, locale: string, pattern = 'd MMM yyyy'): string {
  let date: Date;
  if (typeof input === 'string') {
    // Calendar dates are plain YYYY-MM-DD concepts: build a local date so the
    // displayed day never shifts because of the viewer's timezone offset.
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
    date = dateOnly
      ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
      : parseISO(input);
  } else {
    date = input;
  }
  if (Number.isNaN(date.getTime())) return '—';
  return format(date, pattern, { locale: locale === 'hi' ? hiLocale : enUS });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function truncate(text: string, length = 120): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trimEnd()}…`;
}
