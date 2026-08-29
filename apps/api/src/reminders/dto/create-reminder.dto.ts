import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

/** Provide exactly one of taskId / eventId — the service enforces the XOR and ownership. */
export class CreateReminderDto {
  @IsOptional()
  @IsString()
  taskId?: string;

  @IsOptional()
  @IsString()
  eventId?: string;

  @IsDateString({}, { message: 'Invalid reminder time.' })
  reminderTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Message is too long.' })
  message?: string | null;

  @IsOptional()
  @IsBoolean()
  channelInApp?: boolean;

  @IsOptional()
  @IsBoolean()
  channelEmail?: boolean;
}
