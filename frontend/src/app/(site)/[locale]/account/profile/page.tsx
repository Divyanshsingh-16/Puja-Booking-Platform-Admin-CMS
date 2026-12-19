'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

export default function AccountProfilePage() {
  const t = useTranslations('account');
  const ta = useTranslations('auth');
  const router = useRouter();
  const { user, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword !== confirm) {
      setError(ta('mismatch'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.patch('/auth/change-password', { currentPassword, newPassword });
      toast.success(t('passwordChanged'));
      await logout();
      router.push('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-3xl font-semibold">{t('profile')}</h1>

      <div className="mt-5 rounded-lg border bg-card p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-surface text-gold">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
            <p className="text-[10px] uppercase tracking-wider text-gold">{user?.role.replace(/_/g, ' ')}</p>
          </div>
        </div>
      </div>

      <form onSubmit={changePassword} className="mt-5 rounded-lg border bg-card p-5">
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
          <KeyRound className="h-4 w-4 text-gold" /> {t('changePassword')}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="current-password">{t('currentPassword')}</Label>
            <Input id="current-password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          <div>
            <Label htmlFor="new-password">{t('newPassword')}</Label>
            <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
          </div>
          <div>
            <Label htmlFor="confirm-password">{ta('confirmPassword')}</Label>
            <Input id="confirm-password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
          </div>
        </div>
        {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}
        <Button type="submit" className="mt-4" disabled={saving}>
          {saving ? '…' : t('changePassword')}
        </Button>
      </form>
    </div>
  );
}
