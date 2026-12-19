import type { MenuItem } from '@/types/api';

/** Fallbacks used when the CMS menu API is unreachable. CMS menus take precedence. */
export const defaultHeaderMenu: MenuItem[] = [
  { label: { en: 'Home', hi: 'होम' }, url: '/' },
  { label: { en: 'About', hi: 'परिचय' }, url: '/about-us' },
  { label: { en: 'Puja Services', hi: 'पूजा सेवाएँ' }, url: '/puja-services' },
  { label: { en: 'Puja Dates', hi: 'पूजा तिथियाँ' }, url: '/puja-dates' },
  { label: { en: 'Temple Guide', hi: 'मंदिर मार्गदर्शिका' }, url: '/trimbakeshwar-temple' },
  { label: { en: 'Blog', hi: 'ब्लॉग' }, url: '/blog' },
  { label: { en: 'Gallery', hi: 'गैलरी' }, url: '/gallery' },
  { label: { en: 'Contact', hi: 'संपर्क' }, url: '/contact-us' },
];

export const defaultFooterMenu: MenuItem[] = [
  { label: { en: 'Puja Services', hi: 'पूजा सेवाएँ' }, url: '/puja-services' },
  { label: { en: 'Puja Dates', hi: 'पूजा तिथियाँ' }, url: '/puja-dates' },
  { label: { en: 'FAQs', hi: 'सामान्य प्रश्न' }, url: '/faqs' },
  { label: { en: 'Contact', hi: 'संपर्क' }, url: '/contact-us' },
];

export const defaultLegalMenu: MenuItem[] = [
  { label: { en: 'Privacy Policy', hi: 'गोपनीयता नीति' }, url: '/privacy-policy' },
  { label: { en: 'Terms & Conditions', hi: 'नियम एवं शर्तें' }, url: '/terms-and-conditions' },
  { label: { en: 'Cancellation Policy', hi: 'रद्दीकरण नीति' }, url: '/cancellation-policy' },
  { label: { en: 'Refund Policy', hi: 'धनवापसी नीति' }, url: '/refund-policy' },
];
