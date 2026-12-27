import { NotFoundException } from '@nestjs/common';

/** Thrown when an event does not exist OR the user may not access it — same 404 either way, never leak ownership. */
export class CalendarEventNotFoundException extends NotFoundException {
  constructor() {
    super('Event not found.');
  }
}
