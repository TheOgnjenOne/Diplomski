import { NotFoundException } from '@nestjs/common';

/** Thrown when a guest/invitation does not exist OR is not the caller's to act on — same 404 either way. */
export class GuestNotFoundException extends NotFoundException {
  constructor() {
    super('Invitation not found.');
  }
}
