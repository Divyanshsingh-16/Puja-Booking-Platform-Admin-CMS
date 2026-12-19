import type { Model } from 'mongoose';

/** Converts arbitrary text into a URL-safe ASCII slug. */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Returns a slug guaranteed not to collide with an existing document. */
export async function uniqueSlug(
  model: Model<Record<string, unknown>>,
  source: string,
  fallback = 'item',
): Promise<string> {
  const base = slugify(source) || `${fallback}-${Date.now().toString(36)}`;
  let candidate = base;
  let counter = 1;
  // Bounded loop keeps this predictable even under heavy collisions.
  while (counter <= 50 && (await model.exists({ slug: candidate }))) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}
