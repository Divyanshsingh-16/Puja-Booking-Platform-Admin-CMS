import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, pickTranslation, translationCompleteness } from '@pandit/shared';

describe('localization helpers', () => {
  it('returns the requested locale when translated', () => {
    expect(pickTranslation({ en: 'Hello', hi: 'नमस्ते' }, 'hi')).toBe('नमस्ते');
  });

  it('falls back to English when Hindi is missing', () => {
    expect(pickTranslation({ en: 'Hello', hi: '' }, 'hi')).toBe('Hello');
  });

  it('falls back for unknown content', () => {
    expect(pickTranslation(null, 'hi')).toBe('');
    expect(DEFAULT_LOCALE).toBe('en');
  });

  it('computes translation completeness', () => {
    expect(translationCompleteness({ en: 'a', hi: 'b' })).toBe(100);
    expect(translationCompleteness({ en: 'a', hi: '' })).toBe(50);
    expect(translationCompleteness(null)).toBe(0);
  });
});
