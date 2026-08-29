import type { Task } from '@aph/types';
import { toCategoryDto } from '../../categories/mappers/category.mapper';
import type { TaskWithCategory } from '../task-repository.interface';

/** Maps the persistence entity (+ eager category) to the public contract (dates → ISO strings). */
export function toTaskDto(task: TaskWithCategory): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    startDate: task.startDate ? task.startDate.toISOString() : null,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    category: task.category ? toCategoryDto(task.category) : null,
    showOnCalendar: task.showOnCalendar,
    isPrivate: task.isPrivate,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    updatesCount: task._count.updates,
  };
}
