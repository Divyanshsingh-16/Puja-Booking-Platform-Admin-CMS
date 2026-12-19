import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/public/logo';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <section className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_0.9fr] lg:items-stretch lg:py-14">
      <div className="mx-auto flex w-full max-w-md flex-col justify-center py-4">
        <Link href="/" className="mb-8 inline-flex items-center gap-2.5">
          <Logo className="h-10 w-10" />
          <span className="font-serif text-lg font-semibold">Pandit Ji Puja Services</span>
        </Link>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{subtitle}</p>
        <div className="mt-7">{children}</div>
        {footer ? <div className="mt-6 text-sm text-muted-foreground">{footer}</div> : null}
      </div>

      <div className="relative hidden min-h-[420px] overflow-hidden rounded-lg border border-gold/30 bg-surface lg:block">
        <div className="absolute inset-0 mandala-bg opacity-80" aria-hidden />
        <span className="temple-corner temple-corner-tl" aria-hidden />
        <span className="temple-corner temple-corner-tr" aria-hidden />
        <span className="temple-corner temple-corner-bl" aria-hidden />
        <span className="temple-corner temple-corner-br" aria-hidden />
        <div className="relative flex h-full flex-col items-center justify-center gap-5 p-10 text-center">
          <p className="font-hindi-serif text-7xl text-primary/90">ॐ</p>
          <div className="gold-rule" aria-hidden />
          <p className="max-w-xs font-serif text-xl leading-8 text-foreground/80">
            “May every ritual be performed with devotion, and every devotee be received with care.”
          </p>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Trimbakeshwar</p>
        </div>
      </div>
    </section>
  );
}
