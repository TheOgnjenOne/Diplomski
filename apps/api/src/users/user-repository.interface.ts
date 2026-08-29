import type { Prisma, User } from '@prisma/client';

/** Injection token + contract for user persistence — services depend on this, not Prisma (DIP). */
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: Prisma.UserCreateInput): Promise<User>;
  updateLastLogin(id: string): Promise<void>;
  update(id: string, data: { fullName?: string | null; passwordHash?: string }): Promise<User>;
}
