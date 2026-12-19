'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';

export function ContactForm({ locale }: { locale: string }) {
  const t = useTranslations('contact');
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function update(key: keyof typeof form) {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/enquiries', { ...form, locale });
      toast.success(t('sent'));
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-gold/35 bg-card p-5 sm:p-7">
      <h2 className="font-serif text-2xl font-semibold">{t('formTitle')}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="c-name">{t('name')} *</Label>
          <Input id="c-name" value={form.name} onChange={update('name')} required minLength={2} maxLength={120} />
        </div>
        <div>
          <Label htmlFor="c-email">{t('email')} *</Label>
          <Input id="c-email" type="email" value={form.email} onChange={update('email')} required />
        </div>
        <div>
          <Label htmlFor="c-phone">{t('phone')} *</Label>
          <Input id="c-phone" type="tel" value={form.phone} onChange={update('phone')} required minLength={7} />
        </div>
        <div>
          <Label htmlFor="c-subject">{t('subject')}</Label>
          <Input id="c-subject" value={form.subject} onChange={update('subject')} maxLength={200} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="c-message">{t('message')} *</Label>
          <Textarea id="c-message" value={form.message} onChange={update('message')} required minLength={10} maxLength={4000} rows={5} />
        </div>
      </div>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="mt-5" disabled={submitting}>
        <Send className="h-4 w-4" /> {submitting ? '…' : t('submit')}
      </Button>
    </form>
  );
}
