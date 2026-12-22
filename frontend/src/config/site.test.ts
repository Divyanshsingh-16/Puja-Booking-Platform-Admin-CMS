import { describe, expect, it } from 'vitest';
import { phoneLink, whatsappLink } from './site';

describe('contact links', () => {
  it('builds a WhatsApp link with digits only and an encoded message', () => {
    expect(whatsappLink('+91 98765 43210', 'नमस्ते')).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent('नमस्ते')}`,
    );
    expect(whatsappLink('+91 98765 43210')).toBe('https://wa.me/919876543210');
  });

  it('builds a telephone link and keeps the country code', () => {
    expect(phoneLink('+91 98765 43210')).toBe('tel:+919876543210');
  });

  it('returns an empty string when no number is configured', () => {
    expect(whatsappLink('')).toBe('');
    expect(phoneLink('')).toBe('');
  });
});
