import type { Category as CategoryEntity } from '@prisma/client';
import type { Category } from '@aph/types';

/** Maps the persistence entity to the public contract (dates → ISO strings). */
export function toCategoryDto(category: CategoryEntity): Category {
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    createdAt: category.createdAt.toISOString(),
  };
}
