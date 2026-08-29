import { BadRequestException } from '@nestjs/common';

/** Thrown when a reminder is scheduled at or before the current moment — it would never fire usefully. */
export class InvalidReminderTimeException extends BadRequestException {
  constructor() {
    super('Reminder time must be in the future.');
  }
}
