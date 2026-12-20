'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api } from '@/lib/api';
import { getPath, displayValue, type Row } from './resource-manager';
import { useAdminI18n } from '@/lib/admin-i18n';
import { useLocale } from 'next-intl';

export interface ReadOnlyColumn {
  key: string;
  label: string;
  render?: (item: Row) => ReactNode;
}

interface ReadOnlyTableProps {
  title: string;
  description?: string;
  endpoint: string;
  columns: ReadOnlyColumn[];
  searchable?: boolean;
  pageSize?: number;
  emptyMessage?: string;
  extraQuery?: Record<string, string>;
}

/** Paginated, searchable table for admin resources that are read-only. */
export function ReadOnlyTable({
  title,
  description,
  endpoint,
  columns,
  searchable,
  pageSize = 10,
  emptyMessage,
  extraQuery,
}: ReadOnlyTableProps) {
  const { t, tr } = useAdminI18n();
  const locale = useLocale();
  const [items, setItems] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search) params.set('search', search);
      for (const [key, value] of Object.entries(extraQuery ?? {})) params.set(key, value);
      const { data, meta } = await api.get<Row[]>(`${endpoint}?${params.toString()}`);
      setItems(data);
      setTotal(meta?.total ?? data.length);
      setTotalPages(meta?.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load records');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, pageSize, search, extraQuery]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr(title)}</h1>
          {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tr(description)}</p> : null}
        </div>
        <Button variant="outline" size="icon" onClick={() => void load()} aria-label={t('common.refresh')}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {searchable ? (
        <form
          className="relative mt-5 max-w-md"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="pl-9 pr-20" placeholder={t('common.searchPlaceholder', { title: tr(title).toLowerCase() })} />
          <Button type="submit" size="sm" className="absolute right-1 top-1/2 h-8 -translate-y-1/2">
            {t('common.search')}
          </Button>
        </form>
      ) : null}

      <div className="mt-5 rounded-lg border bg-card">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
              {t('common.tryAgain')}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">{emptyMessage ? tr(emptyMessage) : t('common.noResults')}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key}>{tr(column.label)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item, index) => (
                <TableRow key={String(item._id ?? index)}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className="max-w-[300px]">
                      {column.render ? column.render(item) : displayValue(getPath(item, column.key), tr, locale)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>{t('common.records', { count: total })}</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label={t('common.previousPage')}>
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span>
            {t('common.pageOf', { page, total: totalPages })}
          </span>
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} aria-label={t('common.nextPage')}>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
