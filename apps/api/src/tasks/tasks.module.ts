import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TASK_REPOSITORY } from './task-repository.interface';
import { PrismaTaskRepository } from './prisma-task.repository';
import { TASK_GUEST_REPOSITORY } from './task-guest-repository.interface';
import { PrismaTaskGuestRepository } from './prisma-task-guest.repository';
import { TasksService } from './tasks.service';
import { TaskGuestsService } from './task-guests.service';
import { TaskUpdatesService } from './task-updates.service';
import { TasksController } from './tasks.controller';
import { TaskGuestsController } from './task-guests.controller';
import { TaskUpdatesController } from './task-updates.controller';

@Module({
  imports: [CategoriesModule, UsersModule, NotificationsModule],
  controllers: [TasksController, TaskGuestsController, TaskUpdatesController],
  providers: [
    TasksService,
    { provide: TASK_REPOSITORY, useClass: PrismaTaskRepository },
    TaskGuestsService,
    { provide: TASK_GUEST_REPOSITORY, useClass: PrismaTaskGuestRepository },
    TaskUpdatesService,
  ],
  exports: [TasksService, TaskUpdatesService, TaskGuestsService],
})
export class TasksModule {}
