import type { Metadata } from 'next';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/common/page-hero';
import { ContactForm } from '@/components/public/contact-form';
import { serverApi } from '@/lib/server-api';
import { localized } from '@/lib/utils';
import { siteConfig, whatsappLink } from '@/config/site';
import type { PublicSettings } from '@/types/api';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    title: t('contact'),
    alternates: { canonical: `/${locale}/contact-us`, languages: { en: '/en/contact-us', hi: '/hi/contact-us' } },
  };
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  const [t, tn, tm, settings] = await Promise.all([
    getTranslations('contact'),
    getTranslations('nav'),
    getTranslations('meta'),
    serverApi<PublicSettings>('/settings/public'),
  ]);

  const business = settings?.business;
  const phone = business?.phone ?? siteConfig.contact.phone;
  const whatsapp = business?.whatsapp ?? siteConfig.contact.whatsapp;
  const email = business?.email ?? siteConfig.contact.email;
  const address = localized(business?.address, locale);
  const hours = localized(business?.workingHours, locale);

  return (
    <>
      <PageHero
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbs={[{ label: tn('home'), href: '/' }, { label: tm('contact') }]}
      />

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_360px] lg:py-14">
        <ContactForm locale={locale} />

        <aside className="space-y-4">
          <div className="rounded-lg border border-gold/35 bg-card p-5">
            <h2 className="font-serif text-xl font-semibold">{t('contact')}</h2>
            <ul className="mt-4 space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('phone')}</p>
                  {phone ? (
                    <a href={`tel:${phone.replace(/[^+0-9]/g, '')}`} className="hover:text-primary" dir="ltr">
                      {phone}
                    </a>
                  ) : (
                    <p className="text-muted-foreground">—</p>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('whatsapp')}</p>
                  {whatsapp && whatsappLink(whatsapp) ? (
                    <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-primary" dir="ltr">
                      {whatsapp}
                    </a>
                  ) : (
                    <p className="text-muted-foreground">—</p>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('emailLabel')}</p>
                  {email ? (
                    <a href={`mailto:${email}`} className="break-all hover:text-primary">
                      {email}
                    </a>
                  ) : (
                    <p className="text-muted-foreground">—</p>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('address')}</p>
                  <p className="text-muted-foreground">{address || 'Trimbakeshwar, Nashik, Maharashtra, India'}</p>
                </div>
              </li>
              {hours ? (
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('hours')}</p>
                    <p className="text-muted-foreground">{hours}</p>
                  </div>
                </li>
              ) : null}
            </ul>
          </div>

          <div className="rounded-lg border bg-card p-5">
            <h2 className="font-serif text-xl font-semibold">{t('map')}</h2>
            {business?.mapsUrl ? (
              <Button asChild variant="outline" size="sm" className="mt-3 w-full">
                <a href={business.mapsUrl} target="_blank" rel="noopener noreferrer">
                  Google Maps
                </a>
              </Button>
            ) : (
              <div className="mt-3 flex aspect-video items-center justify-center rounded-md border border-dashed border-gold/35 bg-surface/60 p-4 text-center text-[11px] leading-5 text-muted-foreground">
                {t('mapPlaceholder')}
              </div>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}
