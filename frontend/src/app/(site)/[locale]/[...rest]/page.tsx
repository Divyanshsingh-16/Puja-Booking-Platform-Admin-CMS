import { notFound } from 'next/navigation';

/** Catch-all so unknown localized URLs render the styled, translated 404. */
export default function CatchAllPage() {
  notFound();
}
