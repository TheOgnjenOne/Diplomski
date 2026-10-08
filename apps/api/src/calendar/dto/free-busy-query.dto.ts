import { IsDateString, IsEmail, IsOptional } from 'class-validator';

/**
 * Query for GET /calendar/free-busy — a person's email, the first day (ISO), and optionally the
 * last day of a range. Asking for a week or a month is one request, not one request per day.
 */
export class FreeBusyQueryDto {
  @IsEmail({}, { message: 'A valid email is required.' })
  email!: string;

  @IsDateString({}, { message: 'A valid date is required.' })
  date!: string;

  /** Last day of the range, inclusive. Omitted means the single day in `date`. */
  @IsOptional()
  @IsDateString({}, { message: 'A valid end date is required.' })
  endDate?: string;
}
