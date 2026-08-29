import type { UserProfile } from '@aph/types';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  user: UserProfile | null;
  setSession: (token: string, user: UserProfile) => void;
  setUser: (user: UserProfile) => void;
  clear: () => void;
}

/** Persisted auth session — token + profile survive reloads via localStorage. */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      clear: () => set({ token: null, user: null }),
    }),
    {
      name: 'aph-auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
);
