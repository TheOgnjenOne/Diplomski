import { UnprocessableEntityException } from '@nestjs/common';

/** Spec §7: a user may hold at most 500 calendar events. */
export class EventLimitReachedException extends UnprocessableEntityException {
  constructor(limit: number) {
    super(`You have reached the maximum number of events (${limit}).`);
  }
}
