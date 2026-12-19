import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { getTranslations } from 'next-intl/server';

export default async function NotFound() {
  const t = await getTranslations('errors');
  return (
    <section className="relative flex min-h-[60vh] items-center justify-center overflow-hidden px-4 py-20">
      <div className="pointer-events-none absolute inset-0 mandala-bg opacity-70" aria-hidden />
      <div className="relative max-w-md text-center">
        <p className="font-hindi-serif text-6xl text-gold">ॐ</p>
        <h1 className="mt-4 font-serif text-3xl font-semibold">{t('notFoundTitle')}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{t('notFoundBody')}</p>
        <Button asChild className="mt-6">
          <Link href="/">{t('goHome')}</Link>
        </Button>
      </div>
    </section>
  );
}
