import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { Skeleton } from '@/components/ui/skeleton';
import { TrackBooking } from '@/components/booking/track-booking';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'booking.track' });
  return { title: t('title'), alternates: { canonical: `/${locale}/track-booking` } };
}

export default async function TrackBookingPage({ params }: Props) {
  const { locale } = await params;
  return (
    <Suspense fallback={<div className="container-page py-16"><Skeleton className="h-64" /></div>}>
      <TrackBooking locale={locale} />
    </Suspense>
  );
}
