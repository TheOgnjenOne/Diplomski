import { Module } from '@nestjs/common';
import { NOTIFICATION_REPOSITORY } from './notification-repository.interface';
import { PrismaNotificationRepository } from './prisma-notification.repository';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
