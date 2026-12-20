'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { useAdminI18n } from '@/lib/admin-i18n';
import { useLocale } from 'next-intl';

export type Row = Record<string, unknown>;

export interface SelectOption {
  value: string;
  label: string;
}

export type ResourceFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'select'
  | 'bilingual'
  | 'bilingual-textarea'
  | 'date'
  | 'time'
  | 'tags'
  | 'password';

export interface ResourceField {
  name: string;
  label: string;
  type: ResourceFieldType;
  options?: SelectOption[];
  optionsUrl?: string;
  optionLabel?: (item: Row) => string;
  optionValue?: string;
  required?: boolean;
  placeholder?: string;
  helper?: string;
  createOnly?: boolean;
}

export interface ResourceColumn {
  key: string;
  label: string;
  render?: (item: Row) => ReactNode;
}

export interface ResourceConfig {
  title: string;
  description?: string;
  endpoint: string;
  listEndpoint?: string;
  /** Overrides the per-record path used for PATCH/DELETE (defaults to `${endpoint}/:id`). */
  itemEndpoint?: (id: string) => string;
  searchable?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  fields: ResourceField[];
  columns: ResourceColumn[];
  pageSize?: number;
  emptyMessage?: string;
  idKey?: string;
}

export function getPath(obj: Row, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object') return (acc as Row)[key];
    return undefined;
  }, obj);
}

/** Option label helper for bilingual `name` fields. */
export function labelFromName(item: Row): string {
  const name = item.name as { en?: string; hi?: string } | undefined;
  return name?.en || name?.hi || String(item.slug ?? item._id ?? '');
}

/** Option label helper for Muhurat dates. */
export function labelFromDate(item: Row): string {
  return String(item.date ?? '').slice(0, 10);
}

export function displayValue(value: unknown, tr?: (text: string) => string, locale = 'en'): ReactNode {  if (value === null || value === undefined || value === '') return <span className="text-muted-foreground">—</span>;
  if (typeof value === 'boolean')
    return (
      <Badge variant={value ? 'success' : 'muted'}>{tr ? tr(value ? 'Yes' : 'No') : value ? 'Yes' : 'No'}</Badge>
    );
  if (Array.isArray(value)) return `${value.length} item(s)`;
  if (typeof value === 'object') {
    const record = value as Row;
    if (typeof record.en === 'string' || typeof record.hi === 'string') {
      const preferred = locale === 'hi' ? record.hi : record.en;
      return String(preferred || record.en || record.hi || '—');
    }
    if (record.name) return displayValue(record.name, tr, locale);
    return <span className="text-muted-foreground">{String(record._id ?? 'Object')}</span>;
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return value.slice(0, 10);
  return String(value);
}

const DEFAULT_VALUE = (type: ResourceFieldType): unknown => {
  if (type === 'boolean') return false;
  if (type === 'bilingual' || type === 'bilingual-textarea') return { en: '', hi: '' };
  if (type === 'number') return '';
  return '';
};

function valueFromItem(field: ResourceField, item: Row): unknown {
  const raw = getPath(item, field.name);
  if (field.type === 'select' && raw && typeof raw === 'object') {
    return String((raw as Row)[field.optionValue ?? '_id'] ?? '');
  }
  if (field.type === 'bilingual' || field.type === 'bilingual-textarea') {
    if (raw && typeof raw === 'object') {
      const record = raw as { en?: string; hi?: string };
      return { en: record.en ?? '', hi: record.hi ?? '' };
    }
    return { en: '', hi: '' };
  }
  if (field.type === 'boolean') return Boolean(raw);
  if (field.type === 'date' && raw) return String(raw).slice(0, 10);
  if (field.type === 'tags' && Array.isArray(raw)) return (raw as string[]).join(', ');
  if (raw === null || raw === undefined) return DEFAULT_VALUE(field.type);
  return raw;
}

/** Generic, fully functional admin CRUD screen driven by a per-resource config. */
export function ResourceManager({ config }: { config: ResourceConfig }) {
  const { t, tr } = useAdminI18n();
  const locale = useLocale();
  const idKey = config.idKey ?? '_id';
  const pageSize = config.pageSize ?? 10;
  const [items, setItems] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [formValues, setFormValues] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, SelectOption[]>>({});
  const [deleteTarget, setDeleteTarget] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);

  const listPath = config.listEndpoint ?? `${config.endpoint}/admin/all`;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search) params.set('search', search);
      const { data, meta } = await api.get<Row[]>(`${listPath}?${params.toString()}`);
      setItems(data);
      setTotal(meta?.total ?? data.length);
      setTotalPages(meta?.totalPages ?? 1);
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : 'Could not load records');
    } finally {
      setLoading(false);
    }
  }, [listPath, page, pageSize, search]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let ignore = false;
    for (const field of config.fields) {
      if (!field.optionsUrl || dynamicOptions[field.name]) continue;
      api
        .get<Row[]>(field.optionsUrl)
        .then(({ data }) => {
          if (ignore) return;
          setDynamicOptions((current) => ({
            ...current,
            [field.name]: data.map((item) => ({
              value: String(item[field.optionValue ?? '_id'] ?? ''),
              label: field.optionLabel
                ? field.optionLabel(item)
                : String(getPath(item, 'name.en') ?? getPath(item, 'title.en') ?? item.code ?? item.bookingId ?? item[field.optionValue ?? '_id'] ?? ''),
            })),
          }));
        })
        .catch(() => undefined);
    }
    return () => {
      ignore = true;
    };
  }, [config.fields, dynamicOptions]);

  function openCreate() {
    const defaults: Row = {};
    for (const field of config.fields) defaults[field.name] = DEFAULT_VALUE(field.type);
    setEditing(null);
    setFormValues(defaults);
    setDialogOpen(true);
  }

  function openEdit(item: Row) {
    const values: Row = {};
    for (const field of config.fields) values[field.name] = valueFromItem(field, item);
    setEditing(item);
    setFormValues(values);
    setDialogOpen(true);
  }

  function setValue(name: string, value: unknown) {
    setFormValues((current) => ({ ...current, [name]: value }));
  }

  function buildPayload(): Row {
    const payload: Row = {};
    const setPath = (target: Row, path: string, value: unknown) => {
      const parts = path.split('.');
      let current = target;
      for (let index = 0; index < parts.length - 1; index += 1) {
        const key = parts[index] as string;
        current[key] = (current[key] as Row | undefined) ?? {};
        current = current[key] as Row;
      }
      current[parts[parts.length - 1] as string] = value;
    };
    for (const field of config.fields) {
      if (editing && field.createOnly) continue;
      const value = formValues[field.name];
      let payloadValue: unknown = value;
      if (field.type === 'number') {
        if (value === '' || value === undefined) continue;
        payloadValue = Number(value);
      } else if (field.type === 'tags') {
        payloadValue = String(value ?? '')
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean);
      } else if (field.type === 'date' && !value) {
        continue;
      }
      setPath(payload, field.name, payloadValue);
    }
    return payload;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    for (const field of config.fields) {
      if (!field.required) continue;
      if (editing && field.createOnly) continue;
      const value = formValues[field.name];
      const empty = value === '' || value === null || value === undefined;
      if (empty || (field.type === 'bilingual' && !(value as { en?: string }).en)) {
        toast.error(`${tr(field.label)} - ${t('common.required')}`);
        return;
      }
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      const itemPath = config.itemEndpoint
        ? config.itemEndpoint(String(editing?.[idKey]))
        : `${config.endpoint}/${String(editing?.[idKey])}`;
      if (editing) {
        await api.patch(itemPath, payload);
        toast.success(`${tr(config.title)} ${t('common.updated')}`);
      } else {
        await api.post(config.endpoint, payload);
        toast.success(`${tr(config.title)} ${t('common.created')}`);
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const itemPath = config.itemEndpoint
        ? config.itemEndpoint(String(deleteTarget[idKey]))
        : `${config.endpoint}/${String(deleteTarget[idKey])}`;
      await api.delete(itemPath);
      toast.success(`${tr(config.title)} ${t('common.deleted')}`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.deleteFailed'));
    } finally {
      setDeleting(false);
    }
  }

  function renderInput(field: ResourceField) {
    const value = formValues[field.name];
    switch (field.type) {
      case 'boolean':
        return (
          <div className="flex items-center gap-3 rounded-md border px-3 py-2">
            <Switch checked={Boolean(value)} onCheckedChange={(checked) => setValue(field.name, checked)} id={`field-${field.name}`} />
            <Label htmlFor={`field-${field.name}`} className="cursor-pointer text-sm font-normal">
              {field.label}
            </Label>
          </div>
        );
      case 'select': {
        const options = field.options ?? dynamicOptions[field.name] ?? [];
        return (
          <Select value={String(value ?? '')} onValueChange={(next) => setValue(field.name, next)}>
            <SelectTrigger>
              <SelectValue placeholder={field.placeholder ? tr(field.placeholder) : t('common.select')} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
      case 'textarea':
        return <Textarea value={String(value ?? '')} onChange={(event) => setValue(field.name, event.target.value)} />;
      case 'number':
        return <Input type="number" value={String(value ?? '')} onChange={(event) => setValue(field.name, event.target.value)} />;
      case 'date':
        return <Input type="date" value={String(value ?? '')} onChange={(event) => setValue(field.name, event.target.value)} />;
      case 'time':
        return <Input type="time" value={String(value ?? '')} onChange={(event) => setValue(field.name, event.target.value)} />;
      case 'password':
        return <Input type="password" autoComplete="new-password" value={String(value ?? '')} onChange={(event) => setValue(field.name, event.target.value)} />;
      case 'tags':
        return <Input value={String(value ?? '')} placeholder={t('common.commaTags')} onChange={(event) => setValue(field.name, event.target.value)} />;
      case 'bilingual':
      case 'bilingual-textarea': {
        const record = (value ?? { en: '', hi: '' }) as { en?: string; hi?: string };
        const Field = field.type === 'bilingual' ? Input : Textarea;
        return (
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">{t('common.english')}</p>
              <Field
                value={record.en ?? ''}
                onChange={(event) =>
                  setValue(field.name, { ...record, en: (event as React.ChangeEvent<HTMLInputElement>).target.value })
                }
              />
            </div>
            <div>
              <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">{t('common.hindi')}</p>
              <Field
                value={record.hi ?? ''}
                onChange={(event) =>
                  setValue(field.name, { ...record, hi: (event as React.ChangeEvent<HTMLInputElement>).target.value })
                }
              />
            </div>
          </div>
        );
      }
      default:
        return <Input value={String(value ?? '')} onChange={(event) => setValue(field.name, event.target.value)} />;
    }
  }

  const hasActions = config.canEdit !== false || config.canDelete !== false;
  const columns = useMemo(() => config.columns, [config.columns]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr(config.title)}</h1>
          {config.description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tr(config.description)}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => void load()} aria-label={t('common.refresh')}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          {config.canCreate !== false ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> {t('common.new')}
            </Button>
          ) : null}
        </div>
      </div>

      {config.searchable ? (
        <form
          className="relative mt-5 max-w-md"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t('common.searchPlaceholder', { title: tr(config.title).toLowerCase() })}
            className="pl-9 pr-20"
          />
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
          <div className="p-10 text-center text-sm text-muted-foreground">
            {config.emptyMessage ? tr(config.emptyMessage) : t('common.noRecords')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key}>{tr(column.label)}</TableHead>
                ))}
                {hasActions ? <TableHead className="w-24 text-right">{t('common.actions')}</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={String(item[idKey])}>
                  {columns.map((column) => {
                    const rendered = column.render ? column.render(item) : displayValue(getPath(item, column.key), tr, locale);
                    return (
                      <TableCell key={column.key} className="max-w-[260px]">
                        {typeof rendered === 'string' ? tr(rendered) : rendered}
                      </TableCell>
                    );
                  })}
                  {hasActions ? (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {config.canEdit !== false ? (
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)} aria-label={t('common.edit')}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                        {config.canDelete !== false ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={t('common.delete')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  ) : null}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t('common.editTitle', { title: tr(config.title) })
                : t('common.newTitle', { title: tr(config.title) })}
            </DialogTitle>
            <DialogDescription>{t('common.validatedByApi')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4">
              {config.fields.map((field) => {
                if (editing && field.createOnly) return null;
                return (
                  <div key={field.name}>
                    {field.type !== 'boolean' ? (
                      <Label className="mb-1.5 block">
                        {tr(field.label)}
                        {field.required ? <span className="ml-1 text-destructive">*</span> : null}
                      </Label>
                    ) : null}
                    {renderInput(field)}
                    {field.helper ? <p className="mt-1 text-[11px] text-muted-foreground">{tr(field.helper)}</p> : null}
                  </div>
                );
              })}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{' '}
                {saving ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('common.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('common.deleteBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => void confirmDelete()} disabled={deleting}>
              {deleting ? t('common.deleting') : t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
