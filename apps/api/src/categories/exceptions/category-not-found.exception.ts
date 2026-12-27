import { NotFoundException } from '@nestjs/common';

/** Thrown when a category does not exist OR the user may not access it — same 404 either way, never leak ownership. */
export class CategoryNotFoundException extends NotFoundException {
  constructor() {
    super('Category not found.');
  }
}
