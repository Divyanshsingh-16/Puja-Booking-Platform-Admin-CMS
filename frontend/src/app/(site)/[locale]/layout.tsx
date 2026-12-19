import type { Metadata } from 'next';
import Script from 'next/script';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import '@/app/globals.css';
import { routing } from '@/i18n/routing';
import { fontVariables } from '@/lib/fonts';
import { Providers } from '@/components/providers';
import { AnnouncementBar } from '@/components/public/announcement-bar';
import { PublicHeader } from '@/components/public/public-header';
import { PublicFooter } from '@/components/public/public-footer';
import { WhatsAppFloatingButton } from '@/components/public/whatsapp-floating-button';
import { serverApi } from '@/lib/server-api';
import { siteConfig } from '@/config/site';
import { defaultFooterMenu, defaultHeaderMenu, defaultLegalMenu } from '@/config/navigation';
import type { MenuItem, PublicSettings } from '@/types/api';

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const settings = await serverApi<PublicSettings>('/settings/public');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t('defaultTitle'), template: t('titleTemplate') },
    description: t('defaultDescription'),
    alternates: {
      canonical: `/${locale}`,
      languages: { en: '/en', hi: '/hi' },
    },
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      title: t('defaultTitle'),
      description: t('defaultDescription'),
      locale: locale === 'hi' ? 'hi_IN' : 'en_IN',
    },
    twitter: { card: 'summary_large_image', title: t('defaultTitle'), description: t('defaultDescription') },
    robots: { index: true, follow: true },
    ...(settings?.analytics?.searchConsoleVerification
      ? { verification: { google: settings.analytics.searchConsoleVerification } }
      : {}),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) notFound();
  setRequestLocale(locale);

  const messages = await getMessages();
  const t = await getTranslations({ locale, namespace: 'home.hero' });

  const [settings, headerMenu, footerMenu, legalMenu] = await Promise.all([
    serverApi<PublicSettings>('/settings/public'),
    serverApi<MenuItem[]>('/menus/header'),
    serverApi<MenuItem[]>('/menus/footer'),
    serverApi<MenuItem[]>('/menus/footer_legal'),
  ]);

  const business = settings?.business ?? {
    name: { en: siteConfig.name, hi: 'पंडित जी पूजा सेवाएँ' },
    tagline: { en: siteConfig.tagline, hi: '' },
    phone: siteConfig.contact.phone,
    whatsapp: siteConfig.contact.whatsapp,
    email: siteConfig.contact.email,
    address: { en: '', hi: '' },
    mapsUrl: '',
    workingHours: { en: '', hi: '' },
    social: {},
  };

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        {settings?.analytics?.googleAnalyticsId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${settings.analytics.googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(settings.analytics.googleAnalyticsId)});`}
            </Script>
          </>
        ) : null}
        <NextIntlClientProvider messages={messages}>
          <Providers>
            <AnnouncementBar announcement={settings?.announcement} />
            <PublicHeader
              menu={headerMenu ?? defaultHeaderMenu}
              businessName={business.name}
              tagline={business.tagline}
              phone={business.phone}
              whatsapp={business.whatsapp}
            />
            <main className="flex-1">{children}</main>
            <PublicFooter
              business={business}
              footerMenu={footerMenu ?? defaultFooterMenu}
              legalMenu={legalMenu ?? defaultLegalMenu}
            />
            <WhatsAppFloatingButton phone={business.whatsapp} message={t('ctaWhatsApp')} />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
