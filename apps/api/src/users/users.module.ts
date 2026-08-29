import { Module } from '@nestjs/common';
import { USER_REPOSITORY } from './user-repository.interface';
import { PrismaUserRepository } from './prisma-user.repository';
import { UsersService } from './users.service';

@Module({
  providers: [
    UsersService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
  ],
  exports: [UsersService],
})
export class UsersModule {}
