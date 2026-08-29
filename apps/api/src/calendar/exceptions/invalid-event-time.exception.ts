import { BadRequestException } from '@nestjs/common';

/** Cross-field rule: an event's end must come strictly after its start. */
export class InvalidEventTimeException extends BadRequestException {
  constructor() {
    super('End time must be after start time.');
  }
}
