'use client';

import { useState } from 'react';
import { useParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronRight, Menu, Phone, UserRound } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Logo } from './logo';
import { localized } from '@/lib/utils';
import type { MenuItem } from '@/types/api';
import type { Bilingual } from '@/types/api';

interface MobileNavProps {
  menu: MenuItem[];
  businessName: Bilingual;
  phone?: string;
  whatsapp?: string;
}

export function MobileNav({ menu, businessName, phone }: MobileNavProps) {
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';

  const isActive = (url: string) => {
    if (url === '/') return pathname === '/';
    return pathname === url || pathname.startsWith(`${url}/`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t('menu')}>
          <Menu className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="inset-y-0 left-auto right-0 top-0 h-full w-80 max-w-[85vw] translate-x-0 translate-y-0 gap-0 rounded-none border-l p-0 data-[state=open]:slide-in-from-right">
        <DialogHeader className="flex flex-row items-center justify-between border-b px-5 py-4 text-left">
          <div className="flex items-center gap-2">
            <Logo className="h-8 w-8" />
            <div>
              <DialogTitle className="font-serif text-base">{localized(businessName, locale)}</DialogTitle>
              <DialogDescription className="text-[10px] uppercase tracking-[0.2em] text-gold">
                Trimbakeshwar
              </DialogDescription>
            </div>
          </div>
          <span className="w-6" aria-hidden />
        </DialogHeader>

        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label={t('menu')}>
          {menu.map((item) => (
            <Link
              key={item.url + item.label.en}
              href={item.url}
              onClick={() => setOpen(false)}
              className={`flex items-center justify-between rounded-md px-3 py-3 text-sm transition-colors hover:bg-muted ${
                isActive(item.url) ? 'bg-muted font-medium text-primary' : 'text-foreground/80'
              }`}
            >
              {localized(item.label, locale)}
              <ChevronRight className="h-4 w-4 opacity-40" />
            </Link>
          ))}
          <Separator className="my-3" />
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-foreground/80 hover:bg-muted"
          >
            <UserRound className="h-4 w-4" /> {t('account')}
          </Link>
          {phone ? (
            <a
              href={`tel:${phone.replace(/[^+0-9]/g, '')}`}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-foreground/80 hover:bg-muted"
            >
              <Phone className="h-4 w-4" /> {tc('callNow')}
            </a>
          ) : null}
        </nav>

        <div className="border-t p-4">
          <Button asChild className="w-full" onClick={() => setOpen(false)}>
            <Link href="/book-puja">{t('book')}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
