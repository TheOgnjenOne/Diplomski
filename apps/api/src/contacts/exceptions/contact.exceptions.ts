import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';

export class ContactNotFoundException extends NotFoundException {
  constructor() { super('Contact not found.'); }
}

export class ContactAlreadyExistsException extends ConflictException {
  constructor() { super('A contact request with this user already exists.'); }
}

export class CannotAddSelfException extends BadRequestException {
  constructor() { super('You cannot add yourself as a contact.'); }
}

export class ContactNotAcceptedException extends BadRequestException {
  constructor() { super('Calendar sharing can only be changed for an accepted contact.'); }
}
