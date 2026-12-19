import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
  className?: string;
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }: SectionHeadingProps) {
  return (
    <div className={cn('max-w-2xl', align === 'center' ? 'mx-auto text-center' : 'text-left', className)}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight sm:text-4xl">{title}</h2>
      {align === 'center' ? <div className="gold-rule" aria-hidden /> : <div className="mt-5 h-px w-16 bg-gold/50" aria-hidden />}
      {subtitle ? <p className="mt-4 text-pretty text-[15px] leading-7 text-muted-foreground">{subtitle}</p> : null}
    </div>
  );
}
