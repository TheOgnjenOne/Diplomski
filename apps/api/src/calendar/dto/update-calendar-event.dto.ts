import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const RRULE_PATTERN = /^FREQ=(DAILY|WEEKLY(;BYDAY=[A-Z]+(,[A-Z]+)*)?|MONTHLY)$/;

/** Partial update — every field optional. The end > start rule is enforced in the service. */
export class UpdateCalendarEventDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Title cannot be empty.' })
  @MaxLength(255)
  title?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid start time.' })
  startTime?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid end time.' })
  endTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsBoolean()
  isAllDay?: boolean;

  @IsOptional()
  @IsString()
  @Matches(RRULE_PATTERN, { message: 'Invalid recurrence rule.' })
  recurrenceRule?: string | null;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid recurrence end date.' })
  recurrenceUntil?: string | null;

  @IsOptional()
  @IsBoolean()
  isPrivate?: boolean;
}
