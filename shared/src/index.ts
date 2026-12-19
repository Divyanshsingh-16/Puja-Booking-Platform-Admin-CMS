/** Locales supported by the platform. */
export const LOCALES = ['en', 'hi'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** Bilingual content. Hindi may be empty until a human translation is reviewed. */
export interface BilingualText {
  en: string;
  hi: string;
}

/** Bilingual content that may be partially translated. */
export type PartialBilingualText = Partial<Record<Locale, string>>;

/**
 * The platform never auto-publishes machine translations. Consumers must
 * fall back to the default locale when a translation is missing.
 */
export function pickTranslation(
  text: PartialBilingualText | undefined | null,
  locale: Locale,
  fallback: Locale = DEFAULT_LOCALE,
): string {
  if (!text) return '';
  const value = text[locale];
  if (value && value.trim().length > 0) return value;
  return text[fallback] ?? '';
}

/** Translation completeness in percent (0-100) for the supported locales. */
export function translationCompleteness(text: PartialBilingualText | undefined | null): number {
  if (!text) return 0;
  const filled = LOCALES.filter((locale) => (text[locale] ?? '').trim().length > 0).length;
  return Math.round((filled / LOCALES.length) * 100);
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
  message?: string;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

export const BOOKING_STATUSES = [
  'new',
  'pending_verification',
  'pending_payment',
  'confirmed',
  'completed',
  'rejected',
  'cancelled',
  'reschedule_requested',
  'refund_pending',
  'refunded',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, BilingualText> = {
  new: { en: 'New', hi: 'नया' },
  pending_verification: { en: 'Pending verification', hi: 'सत्यापन लंबित' },
  pending_payment: { en: 'Pending payment', hi: 'भुगतान लंबित' },
  confirmed: { en: 'Confirmed', hi: 'पुष्ट' },
  completed: { en: 'Completed', hi: 'पूर्ण' },
  rejected: { en: 'Rejected', hi: 'अस्वीकृत' },
  cancelled: { en: 'Cancelled', hi: 'रद्द' },
  reschedule_requested: { en: 'Reschedule requested', hi: 'पुनर्निर्धारण अनुरोध' },
  refund_pending: { en: 'Refund pending', hi: 'धनवापसी लंबित' },
  refunded: { en: 'Refunded', hi: 'धनवापसी पूर्ण' },
};

/** Statuses that hold a capacity slot. Only these count towards booking capacity. */
export const CAPACITY_HOLDING_STATUSES: BookingStatus[] = [
  'new',
  'pending_verification',
  'pending_payment',
  'confirmed',
  'completed',
  'reschedule_requested',
  'refund_pending',
];

export const PAYMENT_STATUSES = [
  'created',
  'pending',
  'paid',
  'failed',
  'cancelled',
  'refund_pending',
  'refunded',
  'partially_refunded',
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_MODES = ['advance', 'full'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const MUHURAT_STATUSES = ['available', 'fully_booked', 'unavailable', 'special'] as const;
export type MuhuratStatus = (typeof MUHURAT_STATUSES)[number];

export const ADMIN_ROLES = [
  'super_admin',
  'booking_manager',
  'content_manager',
  'calendar_manager',
  'finance_manager',
] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const PERMISSIONS = {
  BOOKINGS_READ: 'bookings:read',
  BOOKINGS_WRITE: 'bookings:write',
  CUSTOMERS_READ: 'customers:read',
  CUSTOMERS_WRITE: 'customers:write',
  PUJAS_READ: 'pujas:read',
  PUJAS_WRITE: 'pujas:write',
  CALENDAR_READ: 'calendar:read',
  CALENDAR_WRITE: 'calendar:write',
  CONTENT_READ: 'content:read',
  CONTENT_WRITE: 'content:write',
  PAYMENTS_READ: 'payments:read',
  PAYMENTS_WRITE: 'payments:write',
  REPORTS_READ: 'reports:read',
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
  ADMINS_MANAGE: 'admins:manage',
  AUDIT_READ: 'audit:read',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  super_admin: Object.values(PERMISSIONS),
  booking_manager: [
    PERMISSIONS.BOOKINGS_READ,
    PERMISSIONS.BOOKINGS_WRITE,
    PERMISSIONS.CUSTOMERS_READ,
    PERMISSIONS.CUSTOMERS_WRITE,
    PERMISSIONS.PUJAS_READ,
    PERMISSIONS.CALENDAR_READ,
    PERMISSIONS.REPORTS_READ,
  ],
  content_manager: [
    PERMISSIONS.CONTENT_READ,
    PERMISSIONS.CONTENT_WRITE,
    PERMISSIONS.PUJAS_READ,
    PERMISSIONS.PUJAS_WRITE,
  ],
  calendar_manager: [
    PERMISSIONS.CALENDAR_READ,
    PERMISSIONS.CALENDAR_WRITE,
    PERMISSIONS.PUJAS_READ,
    PERMISSIONS.BOOKINGS_READ,
  ],
  finance_manager: [
    PERMISSIONS.PAYMENTS_READ,
    PERMISSIONS.PAYMENTS_WRITE,
    PERMISSIONS.BOOKINGS_READ,
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.CUSTOMERS_READ,
  ],
};

/** Service categories shipped as clearly-labelled development samples. */
export const PUJA_CATEGORY_SAMPLES = [
  { slug: 'dosh-nivaran', en: 'Dosh Nivaran', hi: 'दोष निवारण' },
  { slug: 'pitra-karya', en: 'Pitra Karya', hi: 'पितृ कार्य' },
  { slug: 'grah-shanti', en: 'Grah Shanti', hi: 'ग्रह शांति' },
  { slug: 'rudrabhishek', en: 'Rudrabhishek & Jaap', hi: 'रुद्राभिषेक एवं जाप' },
] as const;
