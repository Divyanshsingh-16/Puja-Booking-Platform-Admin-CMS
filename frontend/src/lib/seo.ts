import type { Crumb } from '@/components/common/breadcrumb';

export function breadcrumbJsonLd(items: Crumb[], siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: `${siteUrl}${item.href}` } : {}),
    })),
  };
}

export function articleJsonLd(input: {
  title: string;
  description: string;
  url: string;
  publishedAt?: string | null;
  author?: string;
  image?: string;
  siteName: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.title,
    description: input.description,
    url: input.url,
    ...(input.publishedAt ? { datePublished: input.publishedAt } : {}),
    ...(input.image ? { image: [input.image] } : {}),
    author: { '@type': 'Person', name: input.author ?? input.siteName },
    publisher: { '@type': 'Organization', name: input.siteName },
  };
}
