import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'gold' | 'success' | 'warning';
}) {
  return (
    <div className="rounded-lg border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {Icon ? (
          <span
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full',
              tone === 'gold' && 'bg-gold/15 text-gold',
              tone === 'success' && 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
              tone === 'warning' && 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
              tone === 'default' && 'bg-muted text-muted-foreground',
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
