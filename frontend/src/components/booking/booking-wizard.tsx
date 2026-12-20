'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  Loader2,
  Lock,
  MessageCircle,
  Search,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/common/error-state';
import { BookingStepper } from './booking-stepper';
import { BookingSummary } from './booking-summary';
import { DevoteeForm, useDevoteeSchema, type DevoteeFormValues } from './devotee-form';
import { MonthCalendar } from '@/components/public/month-calendar';
import { api } from '@/lib/api';
import { openRazorpayCheckout, loadRazorpay } from '@/lib/razorpay';
import { cn, formatCurrency, formatDate, localized } from '@/lib/utils';
import type { CalendarDay, CalendarSlot, PublicBooking, PublicSettings, Puja } from '@/types/api';

type PaymentStatus = 'none' | 'processing' | 'paid' | 'cancelled' | 'failed';

interface CouponPreview {
  code: string;
  discount: number;
  totalAfterDiscount: number;
}

export function BookingWizard({ locale }: { locale: string }) {
  const t = useTranslations('booking');
  const tc = useTranslations('common');
  const td = useTranslations('dates');
  const tp = useTranslations('pujas');
  const searchParams = useSearchParams();
  const schema = useDevoteeSchema();

  const [step, setStep] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [pujas, setPujas] = useState<Puja[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [puja, setPuja] = useState<Puja | null>(null);
  const [pujaSearch, setPujaSearch] = useState('');

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState('');
  const [day, setDay] = useState<CalendarDay | null>(null);
  const [slot, setSlot] = useState<CalendarSlot | null>(null);

  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const [couponError, setCouponError] = useState('');
  const [terms, setTerms] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'advance' | 'full'>('advance');

  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('none');

  const form = useForm<DevoteeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      country: 'India',
      state: '',
      city: '',
      gotra: '',
      numberOfDevotees: 1,
      requirements: '',
      specialInstructions: '',
    },
  });

  const pujaId = puja?._id;

  /* Load pujas + public settings */
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');
    Promise.all([api.get<Puja[]>('/pujas?limit=100&sort=order'), api.get<PublicSettings>('/settings/public')])
      .then(([pujaRes, settingsRes]) => {
        if (ignore) return;
        setPujas(pujaRes.data);
        setSettings(settingsRes.data);
      })
      .catch((error: unknown) => {
        if (!ignore) setLoadError(error instanceof Error ? error.message : tc('error'));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  /* Preselect puja from ?puja=slug */
  useEffect(() => {
    if (pujas.length === 0 || puja) return;
    const slug = searchParams.get('puja');
    if (!slug) return;
    const found = pujas.find((item) => item.slug === slug);
    if (found) setPuja(found);
  }, [pujas, puja, searchParams]);

  /* Preselect date from ?date=muhuratId */
  useEffect(() => {
    const id = searchParams.get('date');
    if (!id || day) return;
    api
      .get<CalendarDay>(`/muhurat/${id}`)
      .then(({ data }) => {
        setDay(data);
        const parsed = new Date(`${data.date}T00:00:00`);
        setYear(parsed.getFullYear());
        setMonth(parsed.getMonth() + 1);
      })
      .catch(() => undefined);
  }, [searchParams, day]);

  /* Load calendar for the active month */
  useEffect(() => {
    if (step < 1) return;
    let ignore = false;
    setCalendarLoading(true);
    setCalendarError('');
    api
      .get<CalendarDay[]>(`/calendar?year=${year}&month=${month}${pujaId ? `&puja=${pujaId}` : ''}`)
      .then(({ data }) => {
        if (!ignore) setDays(data);
      })
      .catch((error: unknown) => {
        if (!ignore) setCalendarError(error instanceof Error ? error.message : tc('error'));
      })
      .finally(() => {
        if (!ignore) setCalendarLoading(false);
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, year, month, pujaId]);

  const selectPuja = (next: Puja) => {
    if (next._id === pujaId) return;
    setPuja(next);
    setDay(null);
    setSlot(null);
    setCoupon(null);
    setCouponCode('');
    setCouponError('');
  };

  const pricing = useMemo(() => {
    const price = puja?.price ?? 0;
    const discount = coupon?.discount ?? 0;
    const total = Math.max(0, price - discount);
    const advance = puja
      ? puja.advanceAmount > 0
        ? Math.min(puja.advanceAmount, total)
        : Math.ceil((total * (settings?.booking.advancePercentage ?? 30)) / 100)
      : 0;
    const payable = paymentMode === 'full' ? total : advance;
    return { price, discount, total, advance, payable, balance: Math.max(0, total - payable) };
  }, [puja, coupon, settings, paymentMode]);

  const filteredPujas = useMemo(() => {
    const term = pujaSearch.trim().toLowerCase();
    if (!term) return pujas;
    return pujas.filter(
      (item) => item.name.en.toLowerCase().includes(term) || item.name.hi.includes(term) || item.slug.includes(term),
    );
  }, [pujas, pujaSearch]);

  const applyCoupon = useCallback(async () => {
    if (!puja || !couponCode.trim()) return;
    setCouponError('');
    try {
      const { data } = await api.post<CouponPreview>('/coupons/validate', {
        code: couponCode.trim(),
        amount: puja.price,
      });
      setCoupon(data);
      toast.success(t('couponApplied'));
    } catch (error) {
      setCoupon(null);
      setCouponError(error instanceof Error ? error.message : tc('error'));
    }
  }, [puja, couponCode, t, tc]);

  const goNext = async () => {
    if (step === 0 && !puja) {
      toast.error(t('validation.puja'));
      return;
    }
    if (step === 1 && !day) {
      toast.error(t('validation.date'));
      return;
    }
    if (step === 1 && !slot) {
      toast.error(t('validation.slot'));
      return;
    }
    if (step === 2) {
      const valid = await form.trigger();
      if (!valid) return;
    }
    if (step === 3 && !terms) {
      toast.error(t('validation.terms'));
      return;
    }
    setStep((current) => Math.min(4, current + 1));
  };

  const openPayment = useCallback(
    async (target: PublicBooking) => {
      setPaymentStatus('processing');
      setSubmitError('');
      try {
        const { data: order } = await api.post<{
          orderId: string;
          amount: number;
          currency: string;
          keyId: string;
        }>('/payments/create-order', { bookingId: target.id, mode: paymentMode, phone: form.getValues('phone') });

        const loaded = await loadRazorpay();
        if (!loaded) throw new Error('Payment SDK could not be loaded');

        const values = form.getValues();
        const checkout = openRazorpayCheckout({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'Pandit Ji Puja Services',
          description: `Booking ${target.bookingId}`,
          order_id: order.orderId,
          prefill: { name: values.name, email: values.email, contact: values.phone },
          notes: { bookingId: target.bookingId },
          theme: { color: '#E66A12' },
          modal: {
            ondismiss: () => setPaymentStatus((current) => (current === 'paid' ? current : 'cancelled')),
          },
          handler: (response) => {
            void (async () => {
              try {
                await api.post('/payments/verify', {
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                });
                setPaymentStatus('paid');
                toast.success(t('paymentSuccess'));
              } catch (error) {
                setPaymentStatus('failed');
                setSubmitError(error instanceof Error ? error.message : t('paymentError'));
              }
            })();
          },
        });
        if (!checkout) throw new Error('Payment SDK could not be loaded');
      } catch (error) {
        setPaymentStatus('failed');
        setSubmitError(error instanceof Error ? error.message : t('paymentError'));
      }
    },
    [form, paymentMode, t],
  );

  const submitBooking = useCallback(async () => {
    if (!puja || !day || !slot) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const values = form.getValues();
      const { data } = await api.post<PublicBooking>('/bookings', {
        pujaId: puja._id,
        muhuratDateId: day.id,
        timeSlotId: slot.id,
        devotee: { ...values, locale },
        paymentMode,
        ...(coupon ? { couponCode: coupon.code } : {}),
        termsAccepted: true,
      });
      setBooking(data);
      const needsPayment =
        Boolean(settings?.integrations.payments) &&
        data.amount.totalAmount > 0 &&
        !puja.priceOnRequest &&
        data.amount.advanceAmount > 0;
      if (needsPayment) {
        await openPayment(data);
      } else {
        setPaymentStatus('none');
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : tc('error'));
    } finally {
      setSubmitting(false);
    }
  }, [puja, day, slot, form, locale, paymentMode, coupon, settings, openPayment, tc]);

  if (loading) {
    return (
      <div className="container-page py-16">
        <Skeleton className="h-10 w-full max-w-xl" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <Skeleton className="h-[420px]" />
          <Skeleton className="h-[320px]" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title={tc('error')}
          description={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
          retryLabel={tc('retry')}
        />
      </div>
    );
  }

  const summary = (
    <BookingSummary
      puja={puja}
      day={day}
      slot={slot}
      price={pricing.price}
      discount={pricing.discount}
      total={pricing.total}
      advance={pricing.advance}
      balance={pricing.balance}
      locale={locale}
    />
  );

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="mb-8">
        <BookingStepper
          current={step}
          labels={{
            puja: t('steps.puja'),
            date: t('steps.date'),
            details: t('steps.details'),
            review: t('steps.review'),
            payment: t('steps.payment'),
          }}
        />
      </div>

      {step < 4 ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0">
            {step === 0 ? (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl font-semibold">{t('selectPuja')}</h2>
                  <div className="relative w-full max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={pujaSearch}
                      onChange={(event) => setPujaSearch(event.target.value)}
                      placeholder={tp('searchPlaceholder')}
                      className="pl-9"
                      aria-label={tc('search')}
                    />
                  </div>
                </div>
                {filteredPujas.length === 0 ? (
                  <div className="mt-6 rounded-lg border border-dashed border-gold/35 p-10 text-center">
                    <Flame className="mx-auto h-8 w-8 text-gold/70" />
                    <p className="mt-3 text-sm text-muted-foreground">{tp('noPujas')}</p>
                  </div>
                ) : (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {filteredPujas.map((item) => {
                      const selected = item._id === pujaId;
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => selectPuja(item)}
                          aria-pressed={selected}
                          className={cn(
                            'group flex flex-col overflow-hidden rounded-lg border bg-card text-left transition hover:border-gold/60 hover:shadow-md',
                            selected && 'border-primary ring-2 ring-primary/30',
                          )}
                        >
                          <div className="relative aspect-[16/8] w-full overflow-hidden bg-surface">
                            {item.featuredImage?.url ? (
                              <Image
                                src={item.featuredImage.url}
                                alt={localized(item.featuredImage.alt, locale) || localized(item.name, locale)}
                                fill
                                sizes="(max-width: 640px) 100vw, 40vw"
                                className="object-cover transition duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center mandala-bg bg-gradient-to-br from-surface to-secondary/60">
                                <Flame className="h-8 w-8 text-gold/70" />
                              </div>
                            )}
                            {selected ? (
                              <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-foreground">
                                <CheckCircle2 className="h-4 w-4" />
                              </span>
                            ) : null}
                          </div>
                          <div className="p-4">
                            <h3 className="font-serif text-lg font-semibold">{localized(item.name, locale)}</h3>
                            <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                              {localized(item.shortDescription, locale)}
                            </p>
                            <div className="mt-2 flex items-center justify-between text-xs">
                              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <Clock className="h-3 w-3 text-gold" />
                                {tc.raw('duration').replace('{count}', String(item.durationMinutes))}
                              </span>
                              <span className="font-medium text-primary">
                                {item.priceOnRequest || item.price === 0 ? tc('priceOnRequest') : formatCurrency(item.price)}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : null}

            {step === 1 ? (
              <section>
                <h2 className="mb-4 font-serif text-2xl font-semibold">{t('selectDate')}</h2>
                <MonthCalendar
                  year={year}
                  month={month}
                  days={days}
                  selectedId={day?.id}
                  onSelect={(selectedDay) => {
                    setDay(selectedDay);
                    setSlot(null);
                  }}
                  onMonthChange={(nextYear, nextMonth) => {
                    setYear(nextYear);
                    setMonth(nextMonth);
                  }}
                  locale={locale}
                  loading={calendarLoading}
                />
                {calendarError ? (
                  <p className="mt-3 text-sm text-destructive">{calendarError}</p>
                ) : null}

                {day ? (
                  <div className="mt-5 rounded-lg border border-gold/35 bg-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="eyebrow">{td('selected')}</p>
                        <h3 className="mt-1 font-serif text-xl font-semibold">
                          {formatDate(day.date, locale, 'EEEE, d MMMM yyyy')}
                        </h3>
                      </div>
                      <Badge variant={day.bookable ? 'success' : 'warning'}>
                        {td(
                          day.displayStatus === 'fully_booked'
                            ? 'fullyBooked'
                            : day.displayStatus === 'special'
                              ? 'special'
                              : day.displayStatus === 'available'
                                ? 'available'
                                : 'unavailable',
                        )}
                      </Badge>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                      {localized(day.tithi, locale) ? <span>{td('tithi')}: {localized(day.tithi, locale)}</span> : null}
                      {localized(day.nakshatra, locale) ? <span>{td('nakshatra')}: {localized(day.nakshatra, locale)}</span> : null}
                      {day.muhuratStart && day.muhuratEnd ? (
                        <span>
                          {td('muhurat')}: {day.muhuratStart} – {day.muhuratEnd}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('chooseSlot')}</p>
                      {day.slots.length === 0 ? (
                        <p className="mt-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">{t('noSlots')}</p>
                      ) : (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {day.slots.map((item) => {
                            const selected = slot?.id === item.id;
                            const full = item.remaining <= 0;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                disabled={full}
                                onClick={() => setSlot(item)}
                                aria-pressed={selected}
                                className={cn(
                                  'flex items-center justify-between rounded-md border px-3 py-2.5 text-sm transition',
                                  selected && 'border-primary bg-tint ring-1 ring-primary',
                                  !selected && !full && 'hover:border-gold',
                                  full && 'cursor-not-allowed opacity-50',
                                )}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <Clock className="h-3.5 w-3.5 text-gold" /> {item.startTime} – {item.endTime}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  {td.raw('remaining').replace('{count}', String(item.remaining))}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    {localized(day.instructions, locale) ? (
                      <p className="mt-4 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs leading-5 text-muted-foreground">
                        {localized(day.instructions, locale)}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </section>
            ) : null}

            {step === 2 ? (
              <section>
                <h2 className="mb-4 font-serif text-2xl font-semibold">{t('devoteeDetails')}</h2>
                <DevoteeForm form={form} maxDevotees={settings?.booking.maxDevoteesPerBooking ?? 20} />
              </section>
            ) : null}

            {step === 3 ? (
              <section>
                <h2 className="mb-4 font-serif text-2xl font-semibold">{t('review')}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border bg-card p-4">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('pujaPrice')}</p>
                    <p className="mt-1 font-serif text-lg font-semibold">{puja ? localized(puja.name, locale) : '—'}</p>
                    {day ? <p className="mt-1 text-xs text-muted-foreground">{formatDate(day.date, locale, 'd MMM yyyy')}</p> : null}
                    {slot ? <p className="text-xs text-muted-foreground">{slot.startTime} – {slot.endTime}</p> : null}
                  </div>
                  <div className="rounded-lg border bg-card p-4">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('devoteeDetails')}</p>
                    <p className="mt-1 font-medium">{form.getValues('name')}</p>
                    <p className="text-xs text-muted-foreground" dir="ltr">{form.getValues('phone')}</p>
                    <p className="break-all text-xs text-muted-foreground">{form.getValues('email')}</p>
                    <p className="text-xs text-muted-foreground">
                      {form.getValues('numberOfDevotees')} · {form.getValues('gotra') || '—'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-lg border bg-card p-4">
                  <Label htmlFor="coupon">{t('coupon')}</Label>
                  <div className="mt-2 flex gap-2">
                    <Input
                      id="coupon"
                      value={couponCode}
                      onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
                      placeholder="PUJA10"
                      className="uppercase"
                    />
                    <Button type="button" variant="outline" onClick={() => void applyCoupon()} disabled={!couponCode.trim()}>
                      {t('applyCoupon')}
                    </Button>
                  </div>
                  {coupon ? (
                    <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
                      {t('couponApplied')}: {coupon.code} · −{formatCurrency(coupon.discount)}
                    </p>
                  ) : null}
                  {couponError ? <p className="mt-2 text-xs text-destructive">{couponError}</p> : null}
                </div>

                <Separator className="my-5" />
                <div className="flex items-start gap-3">
                  <Checkbox id="terms" checked={terms} onCheckedChange={(value) => setTerms(value === true)} />
                  <div>
                    <Label htmlFor="terms" className="cursor-pointer font-normal leading-6">
                      {t('terms')}
                    </Label>
                    <Link href="/cancellation-policy" className="mt-1 block text-xs text-primary underline underline-offset-2">
                      {t('termsLink')}
                    </Link>
                  </div>
                </div>
              </section>
            ) : null}

            <div className="mt-8 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep((current) => Math.max(0, current - 1))}
                disabled={step === 0}
              >
                <ArrowLeft className="h-4 w-4" /> {tc('back')}
              </Button>
              <Button type="button" onClick={() => void goNext()}>
                {tc('next')} <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:h-fit">{summary}</aside>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">
          {!booking ? (
            <section className="rounded-lg border border-gold/35 bg-card p-5 sm:p-7">
              <h2 className="font-serif text-2xl font-semibold">{t('paymentTitle')}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {(['advance', 'full'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    aria-pressed={paymentMode === mode}
                    className={cn(
                      'rounded-md border p-4 text-left transition',
                      paymentMode === mode ? 'border-primary ring-1 ring-primary' : 'hover:border-gold',
                    )}
                  >
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <CreditCard className="h-4 w-4 text-gold" />
                      {mode === 'advance' ? t('payAdvance') : t('payFull')}
                    </p>
                    <p className="mt-1 font-serif text-xl font-semibold text-primary">
                      {formatCurrency(mode === 'advance' ? pricing.advance : pricing.total)}
                    </p>
                  </button>
                ))}
              </div>

              <dl className="mt-5 space-y-1.5 rounded-md bg-surface/60 p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">{t('pujaPrice')}</dt>
                  <dd>{formatCurrency(pricing.price)}</dd>
                </div>
                {pricing.discount > 0 ? (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <dt>{t('discount')}</dt>
                    <dd>− {formatCurrency(pricing.discount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between font-medium">
                  <dt>{t('total')}</dt>
                  <dd>{formatCurrency(pricing.total)}</dd>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <dt>{t('balance')}</dt>
                  <dd>{formatCurrency(pricing.balance)}</dd>
                </div>
              </dl>

              {settings?.integrations.payments ? (
                <p className="mt-4 flex items-start gap-2 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs leading-5 text-muted-foreground">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                  UPI, cards and net banking are processed securely by Razorpay. Card details are never stored by us.
                </p>
              ) : (
                <p className="mt-4 flex items-start gap-2 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs leading-5 text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                  {t('paymentsDisabled')}
                </p>
              )}

              {submitError ? (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {submitError}
                </p>
              ) : null}

              <Button className="mt-5 w-full" size="lg" onClick={() => void submitBooking()} disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {submitting ? t('submitting') : t('submit')}
              </Button>
              <Button
                variant="ghost"
                className="mt-2 w-full"
                onClick={() => setStep(3)}
                disabled={submitting}
              >
                <ArrowLeft className="h-4 w-4" /> {tc('back')}
              </Button>
            </section>
          ) : (
            <section className="rounded-lg border border-gold/35 bg-card p-5 sm:p-7">
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/50 bg-gold/10 text-gold">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="mt-4 font-serif text-2xl font-semibold">{t('confirmationTitle')}</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  {t.raw('confirmationBody').replace('{bookingId}', booking.bookingId)}
                </p>
                <Badge variant="gold" className="mt-3 font-mono text-sm">
                  {booking.bookingId}
                </Badge>
              </div>

              <Separator className="my-6" />

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <p className="rounded-md bg-surface/60 p-3">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{t('steps.date')}</span>
                  {formatDate(booking.pujaDate.slice(0, 10), locale, 'd MMM yyyy')} · {booking.slotStartTime} – {booking.slotEndTime}
                </p>
                <p className="rounded-md bg-surface/60 p-3">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">{t('total')}</span>
                  {formatCurrency(booking.amount.totalAmount)} · {t('advance')} {formatCurrency(booking.amount.advanceAmount)}
                </p>
              </div>

              {paymentStatus === 'processing' ? (
                <p className="mt-4 flex items-center gap-2 rounded-md border border-gold/30 bg-gold/5 p-3 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" /> {t('paymentTitle')}
                </p>
              ) : null}
              {paymentStatus === 'paid' ? (
                <p className="mt-4 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-400">
                  {t('paymentSuccess')}
                </p>
              ) : null}
              {paymentStatus === 'cancelled' || paymentStatus === 'failed' ? (
                <div className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">
                  <p className="text-xs text-amber-800 dark:text-amber-300">{t('paymentError')}</p>
                  <Button size="sm" className="mt-2" onClick={() => void openPayment(booking)}>
                    <CreditCard className="h-3.5 w-3.5" /> {t('payNow')}
                  </Button>
                </div>
              ) : null}

              <p className="mt-4 text-center text-[11px] leading-5 text-muted-foreground">{t('confirmationNote')}</p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <Link href={`/track-booking?bookingId=${booking.bookingId}`}>{t('trackBooking')}</Link>
                </Button>
                {settings?.business.whatsapp ? (
                  <Button asChild variant="outline">
                    <a
                      href={`https://wa.me/${settings.business.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Booking ${booking.bookingId}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="h-4 w-4" /> {tc('whatsapp')}
                    </a>
                  </Button>
                ) : null}
                <Button asChild variant="ghost">
                  <Link href="/">{tc('back')}</Link>
                </Button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
