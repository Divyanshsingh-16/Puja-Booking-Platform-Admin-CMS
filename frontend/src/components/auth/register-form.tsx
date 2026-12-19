'use client';

import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/auth-context';

export function RegisterForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const { register: registerUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const schema = useMemo(
    () =>
      z
        .object({
          name: z.string().trim().min(2, t('errors.required')).max(120),
          email: z.string().trim().email(t('errors.email')),
          phone: z.string().trim().max(20).optional(),
          password: z.string().min(8, t('errors.password')),
          confirmPassword: z.string(),
        })
        .refine((values) => values.password === values.confirmPassword, {
          message: t('errors.mismatch'),
          path: ['confirmPassword'],
        }),
    [t],
  );

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setSubmitting(true);
    setError('');
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        ...(values.phone ? { phone: values.phone } : {}),
      });
      toast.success(t('registerTitle'));
      router.push('/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  const errors = form.formState.errors;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div className="space-y-4">
        <div>
          <Label htmlFor="reg-name">{t('name')}</Label>
          <Input id="reg-name" autoComplete="name" {...form.register('name')} aria-invalid={Boolean(errors.name)} />
          {errors.name ? <p className="mt-1 text-xs text-destructive">{errors.name.message}</p> : null}
        </div>
        <div>
          <Label htmlFor="reg-email">{t('email')}</Label>
          <Input id="reg-email" type="email" autoComplete="email" {...form.register('email')} aria-invalid={Boolean(errors.email)} />
          {errors.email ? <p className="mt-1 text-xs text-destructive">{errors.email.message}</p> : null}
        </div>
        <div>
          <Label htmlFor="reg-phone">Phone (optional)</Label>
          <Input id="reg-phone" type="tel" autoComplete="tel" dir="ltr" {...form.register('phone')} />
        </div>
        <div>
          <Label htmlFor="reg-password">{t('password')}</Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="pr-10"
              {...form.register('password')}
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{t('passwordHint')}</p>
          {errors.password ? <p className="mt-1 text-xs text-destructive">{errors.password.message}</p> : null}
        </div>
        <div>
          <Label htmlFor="reg-confirm">{t('confirmPassword')}</Label>
          <Input id="reg-confirm" type="password" autoComplete="new-password" {...form.register('confirmPassword')} aria-invalid={Boolean(errors.confirmPassword)} />
          {errors.confirmPassword ? <p className="mt-1 text-xs text-destructive">{errors.confirmPassword.message}</p> : null}
        </div>
      </div>

      {error ? <p role="alert" className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{error}</p> : null}

      <Button type="submit" className="mt-6 w-full" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} {t('register')}
      </Button>
    </form>
  );
}
