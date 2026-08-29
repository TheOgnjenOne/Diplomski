import { IsIn } from 'class-validator';
import { TASK_STATUSES, type TaskStatus } from '@aph/types';

export class UpdateTaskStatusDto {
  @IsIn(TASK_STATUSES, { message: 'Invalid status.' })
  status!: TaskStatus;
}
