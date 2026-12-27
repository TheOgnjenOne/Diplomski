import { ForbiddenException } from '@nestjs/common';

/**
 * Thrown when the caller asks about someone else's calendar without that person having shared it:
 * not an accepted contact, sharing switched off, or no such user at all.
 *
 * All three cases deliberately produce the SAME message so the endpoint cannot be used to probe
 * which email addresses are registered (account enumeration).
 */
export class CalendarNotSharedException extends ForbiddenException {
  constructor() {
    super('This person has not shared their calendar with you.');
  }
}
