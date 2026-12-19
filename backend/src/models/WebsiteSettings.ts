import { Schema, model } from 'mongoose';
import { baseSchemaOptions, bilingualSchema } from './common';

/**
 * Singleton website configuration. Business identity values are deliberately
 * neutral placeholders until the client supplies real information.
 */
const websiteSettingsSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true, immutable: true },
    business: {
      name: { type: bilingualSchema, default: () => ({ en: 'Pandit Ji Puja Services', hi: 'पंडित जी पूजा सेवाएँ' }) },
      tagline: {
        type: bilingualSchema,
        default: () => ({ en: 'Vedic rituals in Trimbakeshwar', hi: 'त्र्यंबकेश्वर में वैदिक अनुष्ठान' }),
      },
      phone: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      email: { type: String, default: '' },
      address: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
      mapsUrl: { type: String, default: '' },
      workingHours: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
      social: {
        facebook: { type: String, default: '' },
        instagram: { type: String, default: '' },
        youtube: { type: String, default: '' },
        twitter: { type: String, default: '' },
      },
    },
    announcement: {
      enabled: { type: Boolean, default: false },
      text: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
      link: { type: String, default: '' },
    },
    booking: {
      advancePercentage: { type: Number, default: 30, min: 0, max: 100 },
      allowGuestCheckout: { type: Boolean, default: true },
      requireAdminApproval: { type: Boolean, default: true },
      maxDevoteesPerBooking: { type: Number, default: 20, min: 1 },
      cancellationPolicy: { type: bilingualSchema, default: () => ({ en: '', hi: '' }) },
      termsVersion: { type: String, default: '1.0' },
    },
    analytics: {
      googleAnalyticsId: { type: String, default: '' },
      searchConsoleVerification: { type: String, default: '' },
    },
  },
  baseSchemaOptions,
);

export const WebsiteSettings = model('WebsiteSettings', websiteSettingsSchema);
