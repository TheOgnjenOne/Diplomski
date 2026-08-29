import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CONTACT_REPOSITORY } from './contact-repository.interface';
import { PrismaContactRepository } from './prisma-contact.repository';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';

@Module({
  imports: [UsersModule, NotificationsModule],
  controllers: [ContactsController],
  providers: [
    ContactsService,
    { provide: CONTACT_REPOSITORY, useClass: PrismaContactRepository },
  ],
  exports: [ContactsService],
})
export class ContactsModule {}
