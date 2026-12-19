/**
 * Central business configuration. Every client-specific value is a clearly
 * marked placeholder until the business owner supplies real information.
 */
export const siteConfig = {
  name: 'Pandit Ji Puja Services',
  shortName: 'Pandit Ji',
  tagline: 'Traditional Vedic pujas in Trimbakeshwar',
  description:
    'Traditional Vedic puja services in Trimbakeshwar, Nashik. Explore pujas, check Muhurat dates and book online.',
  location: {
    city: 'Trimbakeshwar',
    state: 'Nashik, Maharashtra',
    country: 'India',
    mapsUrl: '',
  },
  contact: {
    // PLACEHOLDER: client contact details have not been provided yet.
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? '',
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '',
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '',
  },
  social: {
    facebook: '',
    instagram: '',
    youtube: '',
  },
  booking: {
    defaultAdvancePercentage: 30,
  },
  adminPath: '/admin',
} as const;

export function whatsappLink(phone: string, message?: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return digits ? `https://wa.me/${digits}${query}` : '';
}

export function phoneLink(phone: string): string {
  return phone ? `tel:${phone.replace(/[^+0-9]/g, '')}` : '';
}
