import { ConflictException } from '@nestjs/common';

export class EmailAlreadyRegisteredException extends ConflictException {
  constructor(email: string) {
    super(`Email "${email}" is already registered.`);
  }
}
