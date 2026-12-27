'use client';

import type { UserProfile } from '@aph/types';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useAuthHydrated } from './use-auth-hydrated';

interface RequireAuthResult {
  ready: boolean;
  user: UserProfile | null;
}

/** Client-side route guard: redirects to /login once we know there is no session. */
export function useRequireAuth(): RequireAuthResult {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (hydrated && !token) {
      router.replace('/login');
    }
  }, [hydrated, token, router]);

  return { ready: hydrated && Boolean(token), user };
}
