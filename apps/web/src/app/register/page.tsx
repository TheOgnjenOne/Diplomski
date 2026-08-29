'use client';

import { Button, Field, Input } from '@aph/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AuthShell } from '@/components/auth/auth-shell';
import { apiErrorMessage, registerRequest } from '@/lib/api';
import { type RegisterValues, registerSchema } from '@/lib/validation/auth';
import { useAuthStore } from '@/stores/auth.store';

export default function RegisterPage() {
  const router = useRouter();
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
    onError: (error) => setServerError(apiErrorMessage(error, 'Sign up failed.')),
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
      eyebrow="Create an account"
      title="Sign up"
      subtitle="A few seconds and you're in."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="text-signal hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message} hint="Optional">
          <Input id="fullName" autoComplete="name" placeholder="Ada Lovelace" {...register('fullName')} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com"
            invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters"
            invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        {serverError && <p className="text-sm text-danger">{serverError}</p>}
        <Button type="submit" className="w-full" loading={mutation.isPending}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
