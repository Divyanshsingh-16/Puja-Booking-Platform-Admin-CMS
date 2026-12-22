import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import '@/app/globals.css';
import { fontVariables } from '@/lib/fonts';
import { Providers } from '@/components/providers';
import { getAdminLocale, getAdminMessages } from '@/i18n/admin-locale';

export const metadata: Metadata = {
  title: { default: 'Admin | Pandit Ji Puja Services', template: '%s | Admin' },
  robots: { index: false, follow: false },
};

/** Root layout for the admin area; locale comes from the shared NEXT_LOCALE cookie. */
export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getAdminLocale();
  const adminMessages = await getAdminMessages(locale);

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <body className="admin-ui min-h-screen bg-background antialiased">
        <NextIntlClientProvider locale={locale} messages={{ admin: adminMessages as never }}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
