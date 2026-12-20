'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import type { MenuItem } from '@/types/api';
import { useAdminI18n } from '@/lib/admin-i18n';

const LOCATIONS = [
  { key: 'header', label: 'Header' },
  { key: 'footer', label: 'Footer' },
  { key: 'footer_legal', label: 'Footer legal' },
] as const;

type LocationKey = (typeof LOCATIONS)[number]['key'];

export default function AdminMenusPage() {
  const { tr } = useAdminI18n();
  const [location, setLocation] = useState<LocationKey>('header');
  const [menus, setMenus] = useState<Record<LocationKey, MenuItem[]> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const results = await Promise.all(LOCATIONS.map((entry) => api.get<MenuItem[]>(`/menus/${entry.key}`)));
      setMenus({
        header: results[0]?.data ?? [],
        footer: results[1]?.data ?? [],
        footer_legal: results[2]?.data ?? [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load menus');
      setMenus({ header: [], footer: [], footer_legal: [] });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const items = menus?.[location] ?? [];

  function setItems(next: MenuItem[]) {
    setMenus((current) => (current ? { ...current, [location]: next } : current));
  }

  function updateItem(index: number, patch: Partial<MenuItem>) {
    setItems(items.map((item, position) => (position === index ? { ...item, ...patch } : item)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [entry] = next.splice(index, 1);
    if (entry) next.splice(target, 0, entry);
    setItems(next.map((item, position) => ({ ...item, sortOrder: position + 1 })));
  }

  async function save() {
    setSaving(true);
    try {
      await api.put(`/menus/${location}`, {
        items: items.map((item, index) => ({
          label: item.label,
          url: item.url,
          isExternal: item.isExternal ?? false,
          isActive: item.isActive ?? true,
          sortOrder: index + 1,
        })),
      });
      toast.success('Menu saved');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr('Navigation')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Public header and footer menus. Internal paths are locale-prefixed automatically.</p>
        </div>
        <Button onClick={() => void save()} disabled={saving || !menus}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save menu
        </Button>
      </div>

      <Tabs value={location} onValueChange={(value) => setLocation(value as LocationKey)} className="mt-5">
        <TabsList>
          {LOCATIONS.map((entry) => (
            <TabsTrigger key={entry.key} value={entry.key}>
              {entry.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}

      <div className="mt-4 space-y-3">
        {menus === null ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24" />)
        ) : items.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">No items in this menu.</p>
        ) : (
          items.map((item, index) => (
            <div key={`${item.url}-${index}`} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[140px] flex-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Label (English)</Label>
                  <Input value={item.label.en} onChange={(event) => updateItem(index, { label: { ...item.label, en: event.target.value } })} />
                </div>
                <div className="min-w-[140px] flex-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Label (हिन्दी)</Label>
                  <Input value={item.label.hi} onChange={(event) => updateItem(index, { label: { ...item.label, hi: event.target.value } })} />
                </div>
                <div className="min-w-[180px] flex-[2]">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">URL</Label>
                  <Input value={item.url} onChange={(event) => updateItem(index, { url: event.target.value })} placeholder="/puja-services" />
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(index, -1)} aria-label="Move up">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(index, 1)} aria-label="Move down">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setItems(items.filter((_, position) => position !== index))} aria-label="Remove">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setItems([...items, { label: { en: '', hi: '' }, url: '/', isActive: true, sortOrder: items.length + 1 }])}
        >
          <Plus className="h-3.5 w-3.5" /> Add item
        </Button>
      </div>
    </div>
  );
}
