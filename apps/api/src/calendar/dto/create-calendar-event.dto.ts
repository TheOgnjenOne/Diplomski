import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

/** Pattern for the mini-RRULE strings the app stores: FREQ=DAILY|WEEKLY[;BYDAY=…]|MONTHLY */
const RRULE_PATTERN = /^FREQ=(DAILY|WEEKLY(;BYDAY=[A-Z]+(,[A-Z]+)*)?|MONTHLY)$/;

export class CreateCalendarEventDto {
  @IsString()
  @IsNotEmpty({ message: 'Title is required.' })
  @MaxLength(255)
  title!: string;

  @IsDateString({}, { message: 'Invalid start time.' })
  startTime!: string;

  @IsDateString({}, { message: 'Invalid end time.' })
  endTime!: string;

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
