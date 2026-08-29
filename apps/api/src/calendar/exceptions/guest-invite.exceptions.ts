import {
  BadRequestException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';

/** The organizer tried to invite themselves to their own event. */
export class CannotInviteSelfException extends BadRequestException {
  constructor() {
    super('You cannot invite yourself to your own event.');
  }
}

/** The email is not registered — guests must be existing system users (spec §3.4). */
export class InvitedUserNotFoundException extends UnprocessableEntityException {
  constructor() {
    super('No user exists with the given email address.');
  }
}

/** This user is already a guest on the event. */
export class GuestAlreadyInvitedException extends ConflictException {
  constructor() {
    super('This user is already invited to this event.');
  }
}
