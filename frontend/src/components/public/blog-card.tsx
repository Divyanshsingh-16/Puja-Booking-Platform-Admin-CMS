import Image from 'next/image';
import { ArrowRight, BookOpen, Flame } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { formatDate, localized } from '@/lib/utils';
import type { BlogPost } from '@/types/api';

interface BlogCardProps {
  post: BlogPost;
  locale: string;
  readTimeLabel: string;
}

export function BlogCard({ post, locale, readTimeLabel }: BlogCardProps) {
  const category = typeof post.category === 'object' ? post.category : null;
  const published = post.publishedAt ?? post.createdAt;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border/80 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-lg">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/9] overflow-hidden bg-surface">
        {post.featuredImage?.url ? (
          <Image
            src={post.featuredImage.url}
            alt={localized(post.featuredImage.alt, locale) || localized(post.title, locale)}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center mandala-bg bg-gradient-to-br from-surface to-secondary/60">
            <BookOpen className="h-9 w-9 text-gold/70" strokeWidth={1.2} />
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {category ? <Badge variant="gold">{localized(category.name, locale)}</Badge> : <Flame className="h-3.5 w-3.5 text-gold" />}
          {published ? <span>{formatDate(published, locale)}</span> : null}
          {post.readingMinutes ? <span>· {readTimeLabel.replace('{count}', String(post.readingMinutes))}</span> : null}
        </div>
        <h3 className="mt-3 font-serif text-xl font-semibold leading-snug">
          <Link href={`/blog/${post.slug}`} className="transition hover:text-primary">
            {localized(post.title, locale)}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{localized(post.excerpt, locale)}</p>
        <Link
          href={`/blog/${post.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-primary transition group-hover:gap-2.5"
        >
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
