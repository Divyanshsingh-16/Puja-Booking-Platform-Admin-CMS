import type { Metadata } from 'next';
import '@/app/globals.css';
import { fontVariables } from '@/lib/fonts';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: { default: 'Admin | Pandit Ji Puja Services', template: '%s | Admin' },
  robots: { index: false, follow: false },
};

/** Root layout for the English-only admin area (separate from the localized site). */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className="min-h-screen bg-background antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
