import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4100/api/v1';
const LOCALES = ['en', 'hi'] as const;

const STATIC_PATHS: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/puja-services', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/puja-dates', priority: 0.9, changeFrequency: 'daily' },
  { path: '/book-puja', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/about-us', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/trimbakeshwar-temple', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/gallery', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/testimonials', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/blog', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/faqs', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact-us', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/privacy-policy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terms-and-conditions', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/cancellation-policy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/refund-policy', priority: 0.3, changeFrequency: 'yearly' },
];

async function fetchSlugs(path: string): Promise<string[]> {
  try {
    const response = await fetch(`${API_URL}${path}`, { next: { revalidate: 3600 } });
    if (!response.ok) return [];
    const json = (await response.json()) as { data?: { slug?: string }[] };
    return (json.data ?? []).map((item) => item.slug).filter((slug): slug is string => Boolean(slug));
  } catch {
    // The sitemap must always be generated, even when the API is down.
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of LOCALES) {
    for (const entry of STATIC_PATHS) {
      entries.push({
        url: `${BASE_URL}/${locale}${entry.path}`,
        lastModified: new Date(),
        changeFrequency: entry.changeFrequency,
        priority: entry.priority,
        alternates: {
          languages: Object.fromEntries(
            LOCALES.map((alternate) => [alternate, `${BASE_URL}/${alternate}${entry.path}`]),
          ),
        },
      });
    }
  }

  const [pujaSlugs, blogSlugs] = await Promise.all([fetchSlugs('/pujas?limit=100'), fetchSlugs('/blogs?limit=100')]);
  for (const locale of LOCALES) {
    for (const slug of pujaSlugs) {
      entries.push({
        url: `${BASE_URL}/${locale}/puja-services/${slug}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
      });
    }
    for (const slug of blogSlugs) {
      entries.push({
        url: `${BASE_URL}/${locale}/blog/${slug}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  }

  return entries;
}
