import { useMutation } from '@tanstack/react-query';
import { changePasswordRequest, updateProfileRequest } from '@/lib/api/auth';
import { useAuthStore } from '@/stores/auth.store';

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: updateProfileRequest,
    onSuccess: (user) => setUser(user),
  });
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePasswordRequest });
}
