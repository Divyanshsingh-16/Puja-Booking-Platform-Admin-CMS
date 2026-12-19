import { BadgeCheck, Quote, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDate, localized } from '@/lib/utils';
import type { Testimonial } from '@/types/api';

export function TestimonialCard({ testimonial, locale }: { testimonial: Testimonial; locale: string }) {
  return (
    <figure className="relative flex h-full flex-col rounded-lg border border-border/80 bg-card p-6">
      <Quote className="absolute right-5 top-5 h-8 w-8 text-gold/20" aria-hidden />
      <div className="flex items-center gap-1" aria-label={`${testimonial.rating} / 5`}>
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            className={`h-3.5 w-3.5 ${index < testimonial.rating ? 'fill-gold text-gold' : 'text-border'}`}
          />
        ))}
      </div>
      <blockquote className="mt-4 flex-1 text-sm leading-7 text-foreground/85">
        “{localized(testimonial.message, locale) || testimonial.message.hi || testimonial.message.en}”
      </blockquote>
      <figcaption className="mt-5 flex items-end justify-between gap-3 border-t border-border/70 pt-4">
        <div>
          <p className="text-sm font-medium">{testimonial.name}</p>
          <p className="text-xs text-muted-foreground">
            {testimonial.location}
            {testimonial.createdAt ? ` · ${formatDate(testimonial.createdAt, locale)}` : ''}
          </p>
        </div>
        {testimonial.isVerified ? (
          <Badge variant="success" className="gap-1">
            <BadgeCheck className="h-3 w-3" /> Verified
          </Badge>
        ) : null}
      </figcaption>
    </figure>
  );
}
