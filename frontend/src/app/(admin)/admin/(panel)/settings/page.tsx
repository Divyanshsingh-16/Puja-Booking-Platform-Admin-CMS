'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Save, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { useTranslations } from 'next-intl';
import { useAdminI18n } from '@/lib/admin-i18n';
import type { IntegrationStatus } from '@/types/api';

interface Bilingual {
  en: string;
  hi: string;
}

interface BusinessSettings {
  name: Bilingual;
  tagline: Bilingual;
  phone: string;
  whatsapp: string;
  email: string;
  address: Bilingual;
  mapsUrl: string;
  workingHours: Bilingual;
  social: { facebook: string; instagram: string; youtube: string; twitter: string };
}

interface AnnouncementSettings {
  enabled: boolean;
  text: Bilingual;
  link: string;
}

interface BookingSettings {
  advancePercentage: number;
  allowGuestCheckout: boolean;
  requireAdminApproval: boolean;
  maxDevoteesPerBooking: number;
  cancellationPolicy: Bilingual;
  termsVersion: string;
}

interface AnalyticsSettings {
  googleAnalyticsId: string;
  searchConsoleVerification: string;
}

interface AdminSettingsResponse {
  business?: Partial<BusinessSettings>;
  announcement?: Partial<AnnouncementSettings>;
  booking?: Partial<BookingSettings>;
  analytics?: Partial<AnalyticsSettings>;
}

const EMPTY = { en: '', hi: '' };

const DEFAULT_BUSINESS: BusinessSettings = {
  name: { en: 'Pandit Ji Puja Services', hi: 'पंडित जी पूजा सेवाएँ' },
  tagline: EMPTY,
  phone: '',
  whatsapp: '',
  email: '',
  address: EMPTY,
  mapsUrl: '',
  workingHours: EMPTY,
  social: { facebook: '', instagram: '', youtube: '', twitter: '' },
};

function BilingualInput({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: Bilingual;
  onChange: (value: Bilingual) => void;
  textarea?: boolean;
}) {
  const Field = textarea ? Textarea : Input;
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field value={value.en} onChange={(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, en: event.target.value })} placeholder="English" />
        <Field value={value.hi} onChange={(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, hi: event.target.value })} placeholder="हिन्दी" />
      </div>
    </div>
  );
}

export default function AdminSettingsPage() {
  const t = useTranslations('admin.settings');
  const { tr } = useAdminI18n();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [business, setBusiness] = useState<BusinessSettings>(DEFAULT_BUSINESS);
  const [announcement, setAnnouncement] = useState<AnnouncementSettings>({ enabled: false, text: EMPTY, link: '' });
  const [booking, setBooking] = useState<BookingSettings>({
    advancePercentage: 30,
    allowGuestCheckout: true,
    requireAdminApproval: true,
    maxDevoteesPerBooking: 20,
    cancellationPolicy: EMPTY,
    termsVersion: '1.0',
  });
  const [analytics, setAnalytics] = useState<AnalyticsSettings>({ googleAnalyticsId: '', searchConsoleVerification: '' });
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);

  useEffect(() => {
    let ignore = false;
    Promise.all([api.get<AdminSettingsResponse>('/settings'), api.get<IntegrationStatus>('/settings/integrations')])
      .then(([settingsRes, integrationsRes]) => {
        if (ignore) return;
        const settings = settingsRes.data;
        if (settings.business) {
          setBusiness({
            ...DEFAULT_BUSINESS,
            ...settings.business,
            social: { ...DEFAULT_BUSINESS.social, ...(settings.business.social ?? {}) },
            name: { ...DEFAULT_BUSINESS.name, ...(settings.business.name ?? {}) },
            tagline: { ...EMPTY, ...(settings.business.tagline ?? {}) },
            address: { ...EMPTY, ...(settings.business.address ?? {}) },
            workingHours: { ...EMPTY, ...(settings.business.workingHours ?? {}) },
          } as BusinessSettings);
        }
        if (settings.announcement) setAnnouncement((current) => ({ ...current, ...settings.announcement }));
        if (settings.booking) setBooking((current) => ({ ...current, ...settings.booking }));
        if (settings.analytics) setAnalytics((current) => ({ ...current, ...settings.analytics }));
        setIntegrations(integrationsRes.data);
      })
      .catch((err: unknown) => toast.error(err instanceof Error ? err.message : t('loadFailed')))
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [t]);

  async function save() {
    setSaving(true);
    try {
      await api.put('/settings', { business, announcement, booking, analytics });
      toast.success(t('saved'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{t('title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {t('save')}
        </Button>
      </div>

      <section className="mt-6 rounded-lg border bg-card p-5">
        <h2 className="font-serif text-xl font-semibold">{t('businessIdentity')}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t('businessHint')}</p>
        <div className="mt-4 grid gap-4">
          <BilingualInput label={tr('Business name')} value={business.name} onChange={(value) => setBusiness({ ...business, name: value })} />
          <BilingualInput label={tr('Tagline')} value={business.tagline} onChange={(value) => setBusiness({ ...business, tagline: value })} />
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>{tr('Phone')}</Label>
              <Input value={business.phone} onChange={(event) => setBusiness({ ...business, phone: event.target.value })} dir="ltr" />
            </div>
            <div>
              <Label>{tr('WhatsApp')}</Label>
              <Input value={business.whatsapp} onChange={(event) => setBusiness({ ...business, whatsapp: event.target.value })} dir="ltr" />
            </div>
            <div>
              <Label>{tr('Email')}</Label>
              <Input value={business.email} onChange={(event) => setBusiness({ ...business, email: event.target.value })} dir="ltr" />
            </div>
          </div>
          <BilingualInput label={tr('Address')} value={business.address} onChange={(value) => setBusiness({ ...business, address: value })} textarea />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>{tr('Google Maps URL')}</Label>
              <Input value={business.mapsUrl} onChange={(event) => setBusiness({ ...business, mapsUrl: event.target.value })} />
            </div>
            <BilingualInput label={tr('Working hours')} value={business.workingHours} onChange={(value) => setBusiness({ ...business, workingHours: value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            {(['facebook', 'instagram', 'youtube', 'twitter'] as const).map((network) => (
              <div key={network}>
                <Label className="capitalize">{network}</Label>
                <Input
                  value={business.social[network]}
                  onChange={(event) => setBusiness({ ...business, social: { ...business.social, [network]: event.target.value } })}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-lg border bg-card p-5">
        <h2 className="font-serif text-xl font-semibold">{t('announcement')}</h2>
        <div className="mt-3 flex items-center gap-3">
          <Switch checked={announcement.enabled} onCheckedChange={(checked) => setAnnouncement({ ...announcement, enabled: checked })} />
          <span className="text-sm">{t('announcementToggle')}</span>
        </div>
        <div className="mt-4 grid gap-4">
          <BilingualInput label={tr('Announcement text')} value={announcement.text} onChange={(value) => setAnnouncement({ ...announcement, text: value })} />
          <div>
            <Label>{tr('Link (optional)')}</Label>
            <Input value={announcement.link} onChange={(event) => setAnnouncement({ ...announcement, link: event.target.value })} placeholder="/puja-dates" />
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-lg border bg-card p-5">
        <h2 className="font-serif text-xl font-semibold">{t('bookingRules')}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label>{tr('Advance percentage')}</Label>
            <Input type="number" min={0} max={100} value={booking.advancePercentage} onChange={(event) => setBooking({ ...booking, advancePercentage: Number(event.target.value) })} />
          </div>
          <div>
            <Label>{tr('Max devotees per booking')}</Label>
            <Input type="number" min={1} max={50} value={booking.maxDevoteesPerBooking} onChange={(event) => setBooking({ ...booking, maxDevoteesPerBooking: Number(event.target.value) })} />
          </div>
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Switch checked={booking.allowGuestCheckout} onCheckedChange={(checked) => setBooking({ ...booking, allowGuestCheckout: checked })} />
            <span className="text-sm">{t('allowGuest')}</span>
          </div>
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Switch checked={booking.requireAdminApproval} onCheckedChange={(checked) => setBooking({ ...booking, requireAdminApproval: checked })} />
            <span className="text-sm">{t('requireApproval')}</span>
          </div>
          <BilingualInput label={tr('Cancellation policy text')} value={booking.cancellationPolicy} onChange={(value) => setBooking({ ...booking, cancellationPolicy: value })} textarea />
        </div>
      </section>

      <section className="mt-5 rounded-lg border bg-card p-5">
        <h2 className="font-serif text-xl font-semibold">{t('analytics')}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label>{tr('Google Analytics measurement ID')}</Label>
            <Input value={analytics.googleAnalyticsId} onChange={(event) => setAnalytics({ ...analytics, googleAnalyticsId: event.target.value })} placeholder="G-XXXXXXX" />
          </div>
          <div>
            <Label>{tr('Search Console verification')}</Label>
            <Input value={analytics.searchConsoleVerification} onChange={(event) => setAnalytics({ ...analytics, searchConsoleVerification: event.target.value })} />
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-lg border bg-card p-5">
        <h2 className="font-serif text-xl font-semibold">{t('integrationStatus')}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{t('integrationHint')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {integrations
            ? Object.entries(integrations).map(([key, entry]) => (
                <div key={key} className="rounded-md border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{entry.label}</p>
                    {entry.configured ? (
                      <Badge variant="success" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" /> {t('configured')}
                      </Badge>
                    ) : (
                      <Badge variant="warning" className="gap-1">
                        <XCircle className="h-3 w-3" /> {t('notConfigured')}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-muted-foreground">{entry.envKeys.join(', ')}</p>
                </div>
              ))
            : null}
        </div>
      </section>
    </div>
  );
}
