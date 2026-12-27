import type { Category, Prisma } from '@prisma/client';

/** Injection token + contract for category persistence — services depend on this, not Prisma (DIP). */
export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

/** Every method is scoped by `userId` so a user can never reach another user's categories. */
export interface CategoryRepository {
  findManyByUser(userId: string): Promise<Category[]>;
  findByIdForUser(id: string, userId: string): Promise<Category | null>;
  countByUser(userId: string): Promise<number>;
  create(userId: string, data: Prisma.CategoryCreateWithoutUserInput): Promise<Category>;
  update(id: string, userId: string, data: Prisma.CategoryUpdateInput): Promise<Category>;
  delete(id: string, userId: string): Promise<void>;
}
