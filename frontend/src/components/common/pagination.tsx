import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
  labels: { previous: string; next: string; pageOf: string };
  className?: string;
}

function hrefFor(basePath: string, params: Record<string, string | undefined>, page: number): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && key !== 'page') search.set(key, value);
  }
  if (page > 1) search.set('page', String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({ page, totalPages, total, basePath, searchParams = {}, labels, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (candidate) => candidate === 1 || candidate === totalPages || Math.abs(candidate - page) <= 1,
  );

  return (
    <nav className={cn('mt-10 flex flex-wrap items-center justify-between gap-4', className)} aria-label="Pagination">
      <div className="flex items-center gap-2">
        <Link
          href={hrefFor(basePath, searchParams, Math.max(1, page - 1))}
          aria-disabled={page <= 1}
          className={cn(
            'inline-flex h-9 items-center gap-1 rounded-md border px-3 text-xs font-medium transition hover:border-gold hover:text-primary',
            page <= 1 && 'pointer-events-none opacity-40',
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> {labels.previous}
        </Link>
        {pages.map((candidate, index) => {
          const previous = pages[index - 1];
          const gap = previous !== undefined && candidate - previous > 1;
          return (
            <span key={candidate} className="flex items-center gap-2">
              {gap ? <span className="text-xs text-muted-foreground">…</span> : null}
              <Link
                href={hrefFor(basePath, searchParams, candidate)}
                aria-current={candidate === page ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 w-9 items-center justify-center rounded-md border text-xs transition',
                  candidate === page
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'hover:border-gold hover:text-primary',
                )}
              >
                {candidate}
              </Link>
            </span>
          );
        })}
        <Link
          href={hrefFor(basePath, searchParams, Math.min(totalPages, page + 1))}
          aria-disabled={page >= totalPages}
          className={cn(
            'inline-flex h-9 items-center gap-1 rounded-md border px-3 text-xs font-medium transition hover:border-gold hover:text-primary',
            page >= totalPages && 'pointer-events-none opacity-40',
          )}
        >
          {labels.next} <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <p className="text-xs text-muted-foreground">
        {labels.pageOf.replace('{page}', String(page)).replace('{total}', String(totalPages))}
        {total !== undefined ? ` · ${total}` : ''}
      </p>
    </nav>
  );
}
