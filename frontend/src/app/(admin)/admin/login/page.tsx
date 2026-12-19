import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminLoginForm } from '@/components/admin/admin-login-form';
import { Logo } from '@/components/public/logo';

export const metadata: Metadata = { title: 'Admin Sign In' };

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <Link href="/en" className="inline-flex items-center gap-2.5">
            <Logo className="h-10 w-10" />
            <div className="leading-tight">
              <p className="font-serif text-lg font-semibold">Pandit Ji</p>
              <p className="text-[9px] uppercase tracking-[0.24em] text-gold">Admin Console</p>
            </div>
          </Link>
          <h1 className="mt-8 font-serif text-3xl font-semibold">Administrator sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage bookings, content, Muhurat dates and payments.
          </p>
          <AdminLoginForm />
        </div>
      </div>

      <div className="relative hidden overflow-hidden border-l border-gold/25 bg-surface lg:block">
        <div className="absolute inset-0 mandala-bg opacity-80" aria-hidden />
        <div className="relative flex h-full flex-col items-center justify-center gap-6 p-12 text-center">
          <p className="font-hindi-serif text-8xl text-primary/90">ॐ</p>
          <div className="gold-rule" aria-hidden />
          <p className="max-w-sm font-serif text-2xl leading-9 text-foreground/80">
            “Service to devotees is service to the divine.”
          </p>
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Trimbakeshwar</p>
        </div>
      </div>
    </div>
  );
}
