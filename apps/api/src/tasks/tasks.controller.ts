import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { Task } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { TasksService } from './tasks.service';
import { toTaskDto } from './mappers/task.mapper';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { TaskFiltersDto } from './dto/task-filters.dto';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() filters: TaskFiltersDto,
  ): Promise<Task[]> {
    return (await this.tasks.list(user.id, filters)).map(toTaskDto);
  }

  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<Task> {
    return toTaskDto(await this.tasks.getById(id, user.id));
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTaskDto,
  ): Promise<Task> {
    return toTaskDto(await this.tasks.create(user.id, dto));
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<Task> {
    return toTaskDto(await this.tasks.update(id, user.id, dto));
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateTaskStatusDto,
  ): Promise<Task> {
    return toTaskDto(await this.tasks.updateStatus(id, user.id, dto.status));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.tasks.remove(id, user.id);
  }

  /** Returns public tasks for a contact — guarded by accepted-contact check. */
  @Get('contact/:userId')
  async contactTasks(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') targetUserId: string,
  ): Promise<Task[]> {
    return (await this.tasks.listContactTasks(user.id, targetUserId)).map(toTaskDto);
  }
}
