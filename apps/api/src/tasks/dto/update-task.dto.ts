import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from '@aph/types';

/** Partial update — every field optional; `status` is accepted here too (PATCH /status is a convenience route). */
export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Title cannot be empty.' })
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsIn(TASK_STATUSES, { message: 'Invalid status.' })
  status?: TaskStatus;

  @IsOptional()
  @IsIn(TASK_PRIORITIES, { message: 'Invalid priority.' })
  priority?: TaskPriority;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid start date.' })
  startDate?: string | null;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid due date.' })
  dueDate?: string | null;

  @IsOptional()
  @IsString()
  categoryId?: string | null;

  @IsOptional()
  @IsBoolean()
  showOnCalendar?: boolean;

  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;
}
