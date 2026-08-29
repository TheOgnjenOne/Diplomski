import { UnprocessableEntityException } from '@nestjs/common';

/** Thrown when a user tries to exceed their category cap. */
export class CategoryLimitReachedException extends UnprocessableEntityException {
  constructor(limit: number) {
    super(`Category limit reached (${limit}).`);
  }
}
