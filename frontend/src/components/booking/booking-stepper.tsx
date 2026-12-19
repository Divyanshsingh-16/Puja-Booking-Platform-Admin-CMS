'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEPS = ['puja', 'date', 'details', 'review', 'payment'] as const;

export function BookingStepper({ current, labels }: { current: number; labels: Record<string, string> }) {
  return (
    <ol className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-2 sm:gap-2" aria-label="Booking progress">
      {STEPS.map((step, index) => {
        const isComplete = index < current;
        const isActive = index === current;
        return (
          <li key={step} className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition',
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : isComplete
                      ? 'border-gold bg-gold/15 text-gold'
                      : 'border-border text-muted-foreground',
                )}
                aria-current={isActive ? 'step' : undefined}
              >
                {isComplete ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span
                className={cn(
                  'hidden truncate text-xs font-medium sm:block',
                  isActive ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {labels[step] ?? step}
              </span>
            </div>
            {index < STEPS.length - 1 ? (
              <span className={cn('h-px flex-1', isComplete ? 'bg-gold/60' : 'bg-border')} aria-hidden />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
