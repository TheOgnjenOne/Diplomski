import { IsIn, IsOptional, IsString } from 'class-validator';
import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from '@aph/types';

/** Query params for GET /tasks — mirrors the AI `list_tasks` tool filters. */
export class TaskFiltersDto {
  @IsOptional()
  @IsIn(TASK_STATUSES, { message: 'Invalid status filter.' })
  status?: TaskStatus;

  @IsOptional()
  @IsIn(TASK_PRIORITIES, { message: 'Invalid priority filter.' })
  priority?: TaskPriority;

  @IsOptional()
  @IsString()
  categoryId?: string;
}
