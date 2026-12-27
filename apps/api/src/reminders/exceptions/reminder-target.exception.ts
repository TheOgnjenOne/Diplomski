import { BadRequestException } from '@nestjs/common';

/** Thrown when a reminder is created/updated without exactly one target (task XOR event). */
export class ReminderTargetException extends BadRequestException {
  constructor() {
    super('A reminder must target exactly one of a task or an event.');
  }
}
