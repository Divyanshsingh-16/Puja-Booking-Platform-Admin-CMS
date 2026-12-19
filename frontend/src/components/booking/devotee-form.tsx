'use client';

import { useMemo } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export interface DevoteeFormValues {
  name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  gotra: string;
  numberOfDevotees: number;
  requirements: string;
  specialInstructions: string;
}

export function useDevoteeSchema() {
  const t = useTranslations('booking.validation');
  return useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t('name')).max(120),
        email: z.string().trim().email(t('email')),
        phone: z
          .string()
          .trim()
          .min(7, t('phone'))
          .max(20)
          .regex(/^[+0-9()\-\s]+$/, t('phone')),
        country: z.string().trim().min(1).max(80),
        state: z.string().trim().max(120),
        city: z.string().trim().max(120),
        gotra: z.string().trim().max(120),
        numberOfDevotees: z.number().int().min(1).max(50),
        requirements: z.string().max(2000),
        specialInstructions: z.string().max(2000),
      }),
    [t],
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-destructive">{message}</p>;
}

export function DevoteeForm({
  form,
  maxDevotees = 20,
}: {
  form: UseFormReturn<DevoteeFormValues>;
  maxDevotees?: number;
}) {
  const t = useTranslations('booking');
  const tc = useTranslations('common');
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label htmlFor="name">
          {t('fields.name')} <span className="text-destructive">*</span>
        </Label>
        <Input id="name" placeholder={t('placeholders.name')} {...register('name')} aria-invalid={Boolean(errors.name)} />
        <FieldError message={errors.name?.message} />
      </div>

      <div>
        <Label htmlFor="phone">
          {t('fields.phone')} <span className="text-destructive">*</span>
        </Label>
        <Input id="phone" type="tel" dir="ltr" placeholder={t('placeholders.phone')} {...register('phone')} aria-invalid={Boolean(errors.phone)} />
        <FieldError message={errors.phone?.message} />
      </div>

      <div>
        <Label htmlFor="email">
          {t('fields.email')} <span className="text-destructive">*</span>
        </Label>
        <Input id="email" type="email" dir="ltr" {...register('email')} aria-invalid={Boolean(errors.email)} />
        <FieldError message={errors.email?.message} />
      </div>

      <div>
        <Label htmlFor="country">{t('fields.country')}</Label>
        <Input id="country" {...register('country')} />
        <FieldError message={errors.country?.message} />
      </div>

      <div>
        <Label htmlFor="state">{t('fields.state')}</Label>
        <Input id="state" {...register('state')} />
      </div>

      <div>
        <Label htmlFor="city">{t('fields.city')}</Label>
        <Input id="city" {...register('city')} />
      </div>

      <div>
        <Label htmlFor="gotra">
          {t('fields.gotra')} <span className="text-[10px] text-muted-foreground">({tc('optional')})</span>
        </Label>
        <Input id="gotra" placeholder={t('placeholders.gotra')} {...register('gotra')} />
      </div>

      <div>
        <Label htmlFor="numberOfDevotees">{t('fields.devotees')}</Label>
        <Input
          id="numberOfDevotees"
          type="number"
          min={1}
          max={maxDevotees}
          {...register('numberOfDevotees', { valueAsNumber: true })}
        />
        <FieldError message={errors.numberOfDevotees?.message} />
      </div>

      <div className="sm:col-span-2">
        <Label htmlFor="requirements">{t('fields.requirements')}</Label>
        <Textarea id="requirements" placeholder={t('placeholders.requirements')} {...register('requirements')} />
      </div>

      <div className="sm:col-span-2">
        <Label htmlFor="specialInstructions">{t('fields.specialInstructions')}</Label>
        <Textarea
          id="specialInstructions"
          placeholder={t('placeholders.specialInstructions')}
          {...register('specialInstructions')}
        />
      </div>
    </div>
  );
}
