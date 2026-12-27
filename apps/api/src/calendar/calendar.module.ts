import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CALENDAR_EVENT_REPOSITORY } from './calendar-event-repository.interface';
import { PrismaCalendarEventRepository } from './prisma-calendar-event.repository';
import { EVENT_GUEST_REPOSITORY } from './event-guest-repository.interface';
import { PrismaEventGuestRepository } from './prisma-event-guest.repository';
import { CalendarEventsService } from './calendar-events.service';
import { EventGuestsService } from './event-guests.service';
import { CalendarEventsController } from './calendar-events.controller';
import { EventGuestsController } from './event-guests.controller';

@Module({
  imports: [UsersModule, NotificationsModule],
  controllers: [CalendarEventsController, EventGuestsController],
  providers: [
    CalendarEventsService,
    EventGuestsService,
    { provide: CALENDAR_EVENT_REPOSITORY, useClass: PrismaCalendarEventRepository },
    { provide: EVENT_GUEST_REPOSITORY, useClass: PrismaEventGuestRepository },
  ],
  exports: [CalendarEventsService, EventGuestsService],
})
export class CalendarModule {}
