import { NotFoundException } from '@nestjs/common';

/** Thrown when a notification does not exist OR the user may not access it — same 404 either way. */
export class NotificationNotFoundException extends NotFoundException {
  constructor() {
    super('Notification not found.');
  }
}
