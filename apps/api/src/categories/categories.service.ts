import { Inject, Injectable } from '@nestjs/common';
import type { Category, Prisma } from '@prisma/client';
import { MAX_CATEGORIES_PER_USER } from '@aph/types';
import {
  CATEGORY_REPOSITORY,
  type CategoryRepository,
} from './category-repository.interface';
import { CategoryNotFoundException } from './exceptions/category-not-found.exception';
import { CategoryLimitReachedException } from './exceptions/category-limit-reached.exception';
import type { CreateCategoryDto } from './dto/create-category.dto';
import type { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
  ) {}

  list(userId: string): Promise<Category[]> {
    return this.categories.findManyByUser(userId);
  }

  async create(userId: string, dto: CreateCategoryDto): Promise<Category> {
    if ((await this.categories.countByUser(userId)) >= MAX_CATEGORIES_PER_USER) {
      throw new CategoryLimitReachedException(MAX_CATEGORIES_PER_USER);
    }
    return this.categories.create(userId, { name: dto.name.trim(), color: dto.color });
  }

  async update(id: string, userId: string, dto: UpdateCategoryDto): Promise<Category> {
    await this.assertOwned(id, userId);
    const data: Prisma.CategoryUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.color !== undefined) data.color = dto.color;
    return this.categories.update(id, userId, data);
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.assertOwned(id, userId);
    await this.categories.delete(id, userId);
  }

  /** Throws 404 unless the category exists and belongs to the user — reused by TasksService. */
  async assertOwned(id: string, userId: string): Promise<Category> {
    const category = await this.categories.findByIdForUser(id, userId);
    if (!category) {
      throw new CategoryNotFoundException();
    }
    return category;
  }
}
