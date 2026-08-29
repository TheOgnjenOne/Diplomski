import { Module } from '@nestjs/common';
import { CATEGORY_REPOSITORY } from './category-repository.interface';
import { PrismaCategoryRepository } from './prisma-category.repository';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';

@Module({
  controllers: [CategoriesController],
  providers: [
    CategoriesService,
    { provide: CATEGORY_REPOSITORY, useClass: PrismaCategoryRepository },
  ],
  exports: [CategoriesService],
})
export class CategoriesModule {}
