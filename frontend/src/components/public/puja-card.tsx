import Image from 'next/image';
import { CalendarDays, Clock, Flame } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, formatCurrency, localized } from '@/lib/utils';
import type { Puja } from '@/types/api';

interface PujaCardProps {
  puja: Puja;
  locale: string;
  labels: { book: string; view: string; priceOnRequest: string; duration: string };
  className?: string;
}

export function PujaCard({ puja, locale, labels, className }: PujaCardProps) {
  const category = typeof puja.category === 'object' ? puja.category : null;

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg border border-border/80 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-xl hover:shadow-foreground/5',
        className,
      )}
    >
      <Link href={`/puja-services/${puja.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-surface">
        {puja.featuredImage?.url ? (
          <Image
            src={puja.featuredImage.url}
            alt={localized(puja.featuredImage.alt, locale) || localized(puja.name, locale)}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center mandala-bg bg-gradient-to-br from-surface to-secondary/70">
            <Flame className="h-10 w-10 text-gold/70 transition-transform duration-500 group-hover:scale-110" strokeWidth={1.2} />
          </div>
        )}
        {category ? (
          <Badge variant="gold" className="absolute left-3 top-3 bg-background/90 backdrop-blur">
            {localized(category.name, locale)}
          </Badge>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-xl font-semibold leading-snug">
          <Link href={`/puja-services/${puja.slug}`} className="transition hover:text-primary">
            {localized(puja.name, locale)}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
          {localized(puja.shortDescription, locale)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-gold" /> {labels.duration.replace('{count}', String(puja.durationMinutes))}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-gold" />
            {puja.priceOnRequest || puja.price === 0 ? labels.priceOnRequest : formatCurrency(puja.price)}
          </span>
        </div>
        <div className="mt-auto flex items-center gap-2 pt-5">
          <Button asChild size="sm" className="flex-1">
            <Link href={`/book-puja?puja=${puja.slug}`}>{labels.book}</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="flex-1">
            <Link href={`/puja-services/${puja.slug}`}>{labels.view}</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
