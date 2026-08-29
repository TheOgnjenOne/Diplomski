import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module';
import { CalendarModule } from '../calendar/calendar.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { REMINDER_REPOSITORY } from './reminder-repository.interface';
import { PrismaReminderRepository } from './prisma-reminder.repository';
import { REMINDER_NOTIFIER } from './notifications/reminder-notifier.interface';
import { InAppReminderNotifier } from './notifications/in-app-reminder-notifier';
import { EmailReminderNotifier } from './notifications/email-reminder-notifier';
import { CompositeReminderNotifier } from './notifications/composite-reminder-notifier';
import { RemindersService } from './reminders.service';
import { RemindersController } from './reminders.controller';
import { ReminderSchedulerService } from './reminder-scheduler.service';

@Module({
  imports: [TasksModule, CalendarModule, NotificationsModule],
  controllers: [RemindersController],
  providers: [
    RemindersService,
    ReminderSchedulerService,
    { provide: REMINDER_REPOSITORY, useClass: PrismaReminderRepository },
    // Composite notifier fans a fired reminder out to every enabled channel (Strategy + Composite).
    InAppReminderNotifier,
    EmailReminderNotifier,
    { provide: REMINDER_NOTIFIER, useClass: CompositeReminderNotifier },
  ],
  exports: [RemindersService],
})
export class RemindersModule {}
