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
import { apiErrorMessage, apiErrorStatus, loginRequest } from '@/lib/api';
import { type LoginValues, loginSchema } from '@/lib/validation/auth';
import { useAuthStore } from '@/stores/auth.store';

export default function LoginPage() {
  const router = useRouter();
  const t = useT();
  const setSession = useAuthStore((state) => state.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const mutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      setSession(data.accessToken, data.user);
      router.push('/dashboard');
    },
    // The server's 401 text is English only, so the message is chosen here, in the active language.
    onError: (error) => setServerError(
      apiErrorStatus(error) === 401 ? t('auth.invalidCredentials') : apiErrorMessage(error, t('auth.signInFailed')),
    ),
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    mutation.mutate(values);
  });

  return (
    <AuthShell
      eyebrow={t('auth.signInEyebrow')}
      title={t('auth.signInTitle')}
      subtitle={t('auth.signInSubtitle')}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <Link href="/register" className="text-signal hover:underline">
            {t('auth.signUpLink')}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
          <Input id="password" type="password" autoComplete="current-password" placeholder="••••••••"
            invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        {serverError && (
          <p className="text-sm text-danger" role="alert">
            {serverError}
          </p>
        )}
        <Button type="submit" className="w-full" loading={mutation.isPending}>
          {t('auth.signInAction')}
        </Button>
      </form>
    </AuthShell>
  );
}
