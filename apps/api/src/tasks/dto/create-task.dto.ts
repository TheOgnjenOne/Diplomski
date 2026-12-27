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

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty({ message: 'Title is required.' })
  @MaxLength(255)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(TASK_STATUSES, { message: 'Invalid status.' })
  status?: TaskStatus;

  @IsOptional()
  @IsIn(TASK_PRIORITIES, { message: 'Invalid priority.' })
  priority?: TaskPriority;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid start date.' })
  startDate?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid due date.' })
  dueDate?: string;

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
