'use client';

import { useParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarDays, Phone, UserRound } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Logo } from './logo';
import { LanguageSwitcher } from './language-switcher';
import { ThemeSwitcher } from './theme-switcher';
import { MobileNav } from './mobile-nav';
import { localized } from '@/lib/utils';
import type { Bilingual, MenuItem } from '@/types/api';

interface PublicHeaderProps {
  menu: MenuItem[];
  businessName: Bilingual;
  tagline?: Bilingual;
  phone?: string;
  whatsapp?: string;
}

export function PublicHeader({ menu, businessName, tagline, phone, whatsapp }: PublicHeaderProps) {
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';

  const isActive = (url: string) => {
    if (url === '/') return pathname === '/';
    return pathname === url || pathname.startsWith(`${url}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center justify-between gap-4 lg:h-20">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label={localized(businessName, locale)}>
          <Logo className="h-9 w-9 transition-transform duration-500 group-hover:rotate-6 lg:h-11 lg:w-11" />
          <span className="flex flex-col leading-tight">
            <span className="font-serif text-base font-semibold tracking-tight sm:text-lg lg:text-xl">
              {localized(businessName, locale)}
            </span>
            <span className="text-[9px] uppercase tracking-[0.24em] text-gold sm:text-[10px]">
              {localized(tagline, locale) || 'Trimbakeshwar'}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label={t('menu')}>
          {menu.map((item) => (
            <Link
              key={item.url + item.label.en}
              href={item.url}
              className={`relative rounded-md px-3 py-2 text-[13px] font-medium transition-colors hover:text-primary ${
                isActive(item.url) ? 'text-primary' : 'text-foreground/75'
              }`}
            >
              {localized(item.label, locale)}
              {isActive(item.url) ? (
                <span className="absolute inset-x-3 -bottom-0.5 h-px bg-gold" aria-hidden />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={tc('callNow')}>
            {phone ? (
              <a href={`tel:${phone.replace(/[^+0-9]/g, '')}`}>
                <Phone className="h-[18px] w-[18px]" />
              </a>
            ) : (
              <Link href="/contact-us">
                <Phone className="h-[18px] w-[18px]" />
              </Link>
            )}
          </Button>
          <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label={t('account')}>
            <Link href="/account">
              <UserRound className="h-[18px] w-[18px]" />
            </Link>
          </Button>
          <Button asChild size="sm" className="ml-1 hidden sm:inline-flex">
            <Link href="/book-puja">
              <CalendarDays className="h-4 w-4" />
              {t('book')}
            </Link>
          </Button>
          <MobileNav menu={menu} businessName={businessName} phone={phone} whatsapp={whatsapp} />
        </div>
      </div>
    </header>
  );
}
