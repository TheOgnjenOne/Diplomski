import { UnprocessableEntityException } from '@nestjs/common';

/** Spec §7: a user may hold at most 1000 tasks. */
export class TaskLimitReachedException extends UnprocessableEntityException {
  constructor(limit: number) {
    super(`You have reached the maximum number of tasks (${limit}).`);
  }
}
