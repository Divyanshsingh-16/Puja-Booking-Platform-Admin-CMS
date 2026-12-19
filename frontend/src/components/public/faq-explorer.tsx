'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { FAQAccordion, type FAQEntry } from '@/components/public/faq-accordion';
import { cn } from '@/lib/utils';

export interface ExplorerFAQ extends FAQEntry {
  category: string;
}

export function FaqExplorer({
  items,
  categoryLabels,
  allLabel = 'All',
}: {
  items: ExplorerFAQ[];
  categoryLabels: Record<string, string>;
  allLabel?: string;
}) {
  const t = useTranslations('faqs');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(() => Array.from(new Set(items.map((item) => item.category))), [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCategory = category === 'all' || item.category === category;
      const matchesSearch =
        !term || item.question.toLowerCase().includes(term) || item.answer.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [items, search, category]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="pl-9"
            aria-label={t('searchPlaceholder')}
          />
        </div>
        {categories.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                category === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-gold',
              )}
            >
              {allLabel}
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                  category === item ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-gold',
                )}
              >
                {categoryLabels[item] ?? item}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-6">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gold/35 p-10 text-center text-sm text-muted-foreground">
            {t('empty')}
          </p>
        ) : (
          <FAQAccordion items={filtered} />
        )}
      </div>
    </div>
  );
}
