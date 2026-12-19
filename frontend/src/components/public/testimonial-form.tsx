'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

export function TestimonialForm({ locale }: { locale: string }) {
  const t = useTranslations('testimonials');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/testimonials', {
        name,
        location,
        rating,
        message,
        locale,
        ...(bookingId ? { bookingId } : {}),
      });
      toast.success(t('submitted'));
      setName('');
      setLocation('');
      setMessage('');
      setBookingId('');
      setRating(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-gold/35 bg-card p-5 sm:p-7">
      <h2 className="font-serif text-2xl font-semibold">{t('formTitle')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('formSubtitle')}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="t-name">{t('name')} *</Label>
          <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} />
        </div>
        <div>
          <Label htmlFor="t-location">{t('location')}</Label>
          <Input id="t-location" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} />
        </div>
      </div>

      <div className="mt-4">
        <Label>{t('rating')}</Label>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} / 5`}
              aria-pressed={rating === value}
              className="p-0.5"
            >
              <Star className={cn('h-6 w-6', value <= rating ? 'fill-gold text-gold' : 'text-border')} />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <Label htmlFor="t-message">{t('message')} *</Label>
        <Textarea id="t-message" value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} maxLength={2000} />
      </div>

      <div className="mt-4">
        <Label htmlFor="t-booking">{t('bookingId')}</Label>
        <Input id="t-booking" value={bookingId} onChange={(e) => setBookingId(e.target.value.toUpperCase())} maxLength={40} placeholder="PJ-2026-ABC123" />
      </div>

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

      <Button type="submit" className="mt-5" disabled={submitting}>
        {submitting ? '…' : t('submit')}
      </Button>
    </form>
  );
}
