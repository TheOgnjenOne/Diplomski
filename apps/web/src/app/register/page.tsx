'use client';

import { Button, Field, Input } from '@aph/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthShell } from '@/components/auth/auth-shell';
import { useT } from '@/lib/i18n';
import { apiErrorMessage, apiErrorStatus, registerRequest } from '@/lib/api';
import { type RegisterValues, registerSchema } from '@/lib/validation/auth';
import { useAuthStore } from '@/stores/auth.store';

export default function RegisterPage() {
  const router = useRouter();
  const t = useT();
  const setSession = useAuthStore((state) => state.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const mutation = useMutation({
    mutationFn: registerRequest,
    onSuccess: (data) => {
      setSession(data.accessToken, data.user);
      router.push('/dashboard');
    },
    onError: (error) => setServerError(
      apiErrorStatus(error) === 409 ? t('auth.emailTaken') : apiErrorMessage(error, t('auth.signUpFailed')),
    ),
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    mutation.mutate({
      email: values.email,
      password: values.password,
      fullName: values.fullName?.trim() ? values.fullName : undefined,
    });
  });

  return (
    <AuthShell
      eyebrow={t('auth.signUpEyebrow')}
      title={t('auth.signUpTitle')}
      subtitle={t('auth.signUpSubtitle')}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link href="/login" className="text-signal hover:underline">
            {t('auth.signInLink')}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field
          label={t('auth.fullNameLabel')}
          htmlFor="fullName"
          error={errors.fullName?.message ? t(errors.fullName.message) : undefined}
          hint={t('common.optional')}
        >
          <Input id="fullName" autoComplete="name" placeholder={t('auth.fullNamePlaceholder')}
            {...register('fullName')} />
        </Field>
        <Field
          label={t('auth.emailLabel')}
          htmlFor="email"
          error={errors.email?.message ? t(errors.email.message) : undefined}
        >
          <Input id="email" type="email" autoComplete="email" placeholder={t('auth.emailPlaceholder')}
            invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <Field
          label={t('auth.passwordLabel')}
          htmlFor="password"
          error={errors.password?.message ? t(errors.password.message) : undefined}
        >
          <Input id="password" type="password" autoComplete="new-password"
            placeholder={t('auth.passwordPlaceholder')}
            invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        {serverError && (
          <p className="text-sm text-danger" role="alert">
            {serverError}
          </p>
        )}
        <Button type="submit" className="w-full" loading={mutation.isPending}>
          {t('auth.signUpAction')}
        </Button>
      </form>
    </AuthShell>
  );
}
