import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { User } from '@prisma/client';
import { USER_REPOSITORY, type UserRepository } from './user-repository.interface';

interface CreateUserInput {
  email: string;
  passwordHash: string;
  fullName?: string;
}

/** Emails are case- and whitespace-insensitive: normalize at the single service choke point
 * so registration, login and guest invites all match the same stored value. */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class UsersService {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findByEmail(normalizeEmail(email));
  }

  /** Null-returning lookup — used by the JWT strategy to reject tokens for deleted users. */
  findById(id: string): Promise<User | null> {
    return this.users.findById(id);
  }

  async getById(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return user;
  }

  create(input: CreateUserInput): Promise<User> {
    return this.users.create({
      email: normalizeEmail(input.email),
      passwordHash: input.passwordHash,
      fullName: input.fullName ?? null,
    });
  }

  markLogin(id: string): Promise<void> {
    return this.users.updateLastLogin(id);
  }

  updateProfile(id: string, fullName: string | null): Promise<User> {
    return this.users.update(id, { fullName });
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.users.update(id, { passwordHash });
  }
}
