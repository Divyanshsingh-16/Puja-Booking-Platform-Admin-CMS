import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Breadcrumb, type Crumb } from './breadcrumb';

interface PageHeroProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  breadcrumbs?: Crumb[];
  children?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function PageHero({ title, subtitle, eyebrow, breadcrumbs, children, className, compact }: PageHeroProps) {
  return (
    <section className={cn('relative overflow-hidden border-b border-gold/20 bg-surface', className)}>
      <div className="pointer-events-none absolute inset-0 mandala-bg opacity-70" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" aria-hidden />
      <div className={cn('container-page relative', compact ? 'py-10' : 'py-14 sm:py-16 lg:py-20')}>
        {breadcrumbs?.length ? <Breadcrumb items={breadcrumbs} className="mb-6" /> : null}
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-2 max-w-3xl text-balance text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">{title}</h1>
        {subtitle ? <p className="mt-4 max-w-2xl text-pretty text-[15px] leading-7 text-muted-foreground">{subtitle}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
