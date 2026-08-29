import { IsDateString, IsEmail } from 'class-validator';

/** Query for GET /calendar/free-busy — a person's email + the day (ISO) to inspect. */
export class FreeBusyQueryDto {
  @IsEmail({}, { message: 'A valid email is required.' })
  email!: string;

  @IsDateString({}, { message: 'A valid date is required.' })
  date!: string;
}
