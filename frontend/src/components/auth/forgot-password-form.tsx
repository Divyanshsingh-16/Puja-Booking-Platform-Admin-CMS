'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Loader2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';

export function ForgotPasswordForm() {
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post<{ sent: boolean; devToken?: string }>('/auth/forgot-password', { email });
      setSent(true);
      setDevToken(data.devToken ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-lg border border-gold/35 bg-surface p-5 text-sm leading-6">
        <p>{t('resetSent')}</p>
        {devToken ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Email is not configured in this environment. Development reset link:{' '}
            <Link href={`/reset-password?token=${devToken}`} className="text-primary underline">
              open reset page
            </Link>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <Label htmlFor="forgot-email">{t('email')}</Label>
      <Input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
      {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
      <Button type="submit" className="mt-5 w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} {t('sendReset')}
      </Button>
    </form>
  );
}
