import { Injectable } from '@nestjs/common';
import type { Category, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CategoryRepository } from './category-repository.interface';

@Injectable()
export class PrismaCategoryRepository implements CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  findManyByUser(userId: string): Promise<Category[]> {
    return this.prisma.category.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  }

  findByIdForUser(id: string, userId: string): Promise<Category | null> {
    return this.prisma.category.findFirst({ where: { id, userId } });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.category.count({ where: { userId } });
  }

  create(userId: string, data: Prisma.CategoryCreateWithoutUserInput): Promise<Category> {
    return this.prisma.category.create({ data: { ...data, user: { connect: { id: userId } } } });
  }

  // `where` combines id + userId so a mismatched owner matches nothing (defence in depth).
  update(id: string, userId: string, data: Prisma.CategoryUpdateInput): Promise<Category> {
    return this.prisma.category.update({ where: { id, userId }, data });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.category.delete({ where: { id, userId } });
  }
}
