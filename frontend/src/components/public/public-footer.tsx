'use client';

import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Facebook, Instagram, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Logo } from './logo';
import { localized } from '@/lib/utils';
import type { Bilingual, MenuItem, PublicSettings } from '@/types/api';

interface PublicFooterProps {
  business: PublicSettings['business'];
  footerMenu: MenuItem[];
  legalMenu: MenuItem[];
}

export function PublicFooter({ business, footerMenu, legalMenu }: PublicFooterProps) {
  const t = useTranslations('footer');
  const tc = useTranslations('common');
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';
  const year = new Date().getFullYear();

  const socials = [
    { href: business.social?.facebook, Icon: Facebook, label: 'Facebook' },
    { href: business.social?.instagram, Icon: Instagram, label: 'Instagram' },
    { href: business.social?.youtube, Icon: Youtube, label: 'YouTube' },
  ].filter((social) => Boolean(social.href));

  return (
    <footer className="relative mt-10 overflow-hidden border-t border-border bg-secondary">
      <div className="pointer-events-none absolute inset-0 mandala-bg opacity-60" aria-hidden />
      <div className="container-page relative py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <Logo className="h-11 w-11" />
              <span className="font-serif text-xl font-semibold">{localized(business.name, locale)}</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">{t('tagline')}</p>
            {socials.length > 0 ? (
              <div className="mt-5 flex items-center gap-2">
                {socials.map(({ href, Icon, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="rounded-full border border-gold/40 p-2 text-foreground/70 transition hover:border-gold hover:text-gold"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-foreground">{t('quickLinks')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footerMenu.map((item) => (
                <li key={item.url + item.label.en}>
                  <Link href={item.url} className="text-muted-foreground transition hover:text-primary">
                    {localized(item.label, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-foreground">{t('legal')}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {legalMenu.map((item) => (
                <li key={item.url + item.label.en}>
                  <Link href={item.url} className="text-muted-foreground transition hover:text-primary">
                    {localized(item.label, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.22em] text-foreground">{t('contact')}</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {business.phone ? (
                <li>
                  <a href={`tel:${business.phone.replace(/[^+0-9]/g, '')}`} className="flex items-start gap-2.5 hover:text-primary">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <span dir="ltr">{business.phone}</span>
                  </a>
                </li>
              ) : null}
              {business.email ? (
                <li>
                  <a href={`mailto:${business.email}`} className="flex items-start gap-2.5 hover:text-primary">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <span className="break-all">{business.email}</span>
                  </a>
                </li>
              ) : null}
              {localized(business.address, locale) ? (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <span>{localized(business.address, locale)}</span>
                </li>
              ) : null}
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>Trimbakeshwar, Nashik, Maharashtra</span>
              </li>
            </ul>
            <Link href="/contact-us" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
              {tc('viewDetails')} →
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {year} {localized(business.name, locale)}. {t('rights')}
          </p>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 sm:flex">
              <span className="h-1 w-1 rounded-full bg-gold" /> {t('madeWith')}
            </span>
            <Link href="/admin/login" className="hover:text-foreground">
              {t('adminLogin')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export type { Bilingual };
