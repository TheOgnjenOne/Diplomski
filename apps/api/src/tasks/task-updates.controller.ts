import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { TaskUpdate } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { TaskUpdatesService } from './task-updates.service';
import { CreateTaskUpdateDto } from './dto/create-task-update.dto';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TaskUpdatesController {
  constructor(private readonly updates: TaskUpdatesService) {}

  @Get(':taskId/updates')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
  ): Promise<TaskUpdate[]> {
    return this.updates.list(taskId, user.id);
  }

  @Post(':taskId/updates')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Body() dto: CreateTaskUpdateDto,
  ): Promise<TaskUpdate> {
    return this.updates.create(taskId, user.id, dto.content);
  }
}
