'use client';

import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { CalendarDays, LayoutDashboard, LogOut, MapPin, UserRound } from 'lucide-react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { cn, initials } from '@/lib/utils';

export function AccountNav() {
  const t = useTranslations('account');
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();
  const locale = (params.locale as string) ?? 'en';
  const { user, logout } = useAuth();
  if (!user) return null;

  const items = [
    { href: '/account', label: t('overview'), Icon: LayoutDashboard, exact: true },
    { href: '/account/bookings', label: t('bookings'), Icon: CalendarDays },
    { href: '/account/profile', label: t('profile'), Icon: UserRound },
    { href: '/track-booking', label: t('support'), Icon: MapPin },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="rounded-lg border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-surface font-serif text-lg font-semibold text-primary">
            {initials(user.name)}
          </div>
          <div>
            <p className="font-serif text-lg font-semibold">{t('welcome').replace('{name}', user.name.split(' ')[0] ?? user.name)}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await logout();
            router.push('/');
            router.refresh();
          }}
        >
          <LogOut className="h-3.5 w-3.5" /> {t('logout')}
        </Button>
      </div>

      <nav className="no-scrollbar mt-4 flex gap-1 overflow-x-auto border-t pt-3" aria-label={t('title')}>
        {items.map(({ href, label, Icon, exact }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm transition',
              isActive(href, exact) ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </Link>
        ))}
        <span className="ml-auto hidden items-center gap-1 self-center pr-1 text-[10px] uppercase tracking-wider text-muted-foreground sm:flex">
          {locale === 'hi' ? 'हिन्दी' : 'English'}
        </span>
      </nav>
    </div>
  );
}
