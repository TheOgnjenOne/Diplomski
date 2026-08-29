import { NotFoundException } from '@nestjs/common';

/** Thrown when a task does not exist OR belongs to another user — same 404 either way, never leak ownership. */
export class TaskNotFoundException extends NotFoundException {
  constructor() {
    super('Task not found.');
  }
}
