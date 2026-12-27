import { NotFoundException } from '@nestjs/common';

/** Thrown when a reminder does not exist OR the user may not access it — same 404 either way, never leak ownership. */
export class ReminderNotFoundException extends NotFoundException {
  constructor() {
    super('Reminder not found.');
  }
}
