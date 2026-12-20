import { describe, expect, it } from 'vitest';
import { matchesMagicBytes } from '../src/controllers/upload.controller';
import { generateBookingId } from '../src/services/booking.service';
import { escapeHtml } from '../src/utils/escapeHtml';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const WEBM = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
const FAKE = Buffer.from('#!/bin/sh\necho owned\n');

describe('upload magic bytes', () => {
  it('accepts a real PNG signature', () => {
    expect(matchesMagicBytes(PNG, 'image/png')).toBe(true);
  });

  it('accepts a real JPEG signature', () => {
    expect(matchesMagicBytes(JPEG, 'image/jpeg')).toBe(true);
  });

  it('accepts a real WebM signature', () => {
    expect(matchesMagicBytes(WEBM, 'video/webm')).toBe(true);
  });

  it('rejects a disguised script', () => {
    expect(matchesMagicBytes(FAKE, 'image/png')).toBe(false);
    expect(matchesMagicBytes(FAKE, 'video/mp4')).toBe(false);
  });

  it('rejects a mismatched declared type', () => {
    expect(matchesMagicBytes(PNG, 'image/jpeg')).toBe(false);
  });

  it('rejects unsupported mime types', () => {
    expect(matchesMagicBytes(PNG, 'application/pdf')).toBe(false);
  });
});

describe('booking id generator', () => {
  it('matches the documented format', () => {
    expect(generateBookingId(2026)).toMatch(/^PJ-2026-[A-Z2-9]{6}$/);
  });

  it('is effectively unique across many calls', () => {
    const ids = new Set(Array.from({ length: 500 }, () => generateBookingId()));
    expect(ids.size).toBe(500);
  });
});

describe('escapeHtml', () => {
  it('escapes every dangerous character', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
    expect(escapeHtml("' & < >")).toBe('&#39; &amp; &lt; &gt;');
  });

  it('handles nullish values', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
    expect(escapeHtml(42)).toBe('42');
  });
});
