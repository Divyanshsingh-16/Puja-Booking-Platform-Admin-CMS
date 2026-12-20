'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/public/logo';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { adminNav } from './admin-nav';

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useTranslations('admin');
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label={t('shell.menu')}>
      {adminNav.map((group) => (
        <div key={group.key}>
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground/70">
            {t(`groups.${group.key}`)}
          </p>
          <ul className="space-y-0.5">
            {group.items.map(({ href, labelKey, Icon }) => {
              const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition',
                      active
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-foreground/70 hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t(labelKey)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebar() {
  const t = useTranslations('admin');
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const brand = (
    <div className="flex h-16 items-center gap-2.5 border-b px-5">
      <Logo className="h-8 w-8" />
      <div className="leading-tight">
        <p className="font-serif text-base font-semibold">{t('login.brand')}</p>
        <p className="text-[9px] uppercase tracking-[0.24em] text-gold">{t('login.console')}</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
        {brand}
        <NavLinks />
        <div className="border-t p-4">
          <Link href="/en" className="text-xs text-muted-foreground hover:text-primary">
            ← {t('shell.viewWebsite')}
          </Link>
        </div>
      </aside>

      <Button
        variant="outline"
        size="icon"
        className="fixed bottom-4 left-4 z-40 shadow-md lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label={t('shell.openMenu')}
      >
        <Menu className="h-4 w-4" />
      </Button>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent className="inset-y-0 left-0 right-auto top-0 h-full w-72 max-w-[85vw] translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-r p-0">
          <DialogTitle className="sr-only">{t('shell.menu')}</DialogTitle>
          <div className="flex h-16 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2">
              <Logo className="h-8 w-8" />
              <span className="font-serif text-base font-semibold">{t('login.brand')}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label={t('shell.closeMenu')}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <NavLinks onNavigate={() => setMobileOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
