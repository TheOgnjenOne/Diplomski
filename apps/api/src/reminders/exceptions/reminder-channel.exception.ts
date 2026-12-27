import { BadRequestException } from '@nestjs/common';

/** Thrown when a reminder would have no delivery channel enabled (in-app and email both off). */
export class ReminderChannelException extends BadRequestException {
  constructor() {
    super('A reminder needs at least one delivery channel (in-app or email).');
  }
}
