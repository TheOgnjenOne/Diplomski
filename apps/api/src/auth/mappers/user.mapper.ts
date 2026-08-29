import type { User } from '@prisma/client';
import type { UserProfile } from '@aph/types';

/** Maps the persistence entity to the public profile contract (never leaks passwordHash). */
export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    createdAt: user.createdAt.toISOString(),
    lastLogin: user.lastLogin ? user.lastLogin.toISOString() : null,
  };
}
