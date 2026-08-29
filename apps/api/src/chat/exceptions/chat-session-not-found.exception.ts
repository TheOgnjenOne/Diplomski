import { NotFoundException } from '@nestjs/common';

/** Thrown when a chat session does not exist OR the user may not access it — same 404 either way. */
export class ChatSessionNotFoundException extends NotFoundException {
  constructor() {
    super('Chat session not found.');
  }
}
