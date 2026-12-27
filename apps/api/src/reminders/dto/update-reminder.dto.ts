import { IsBoolean, IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateReminderDto {
  @IsOptional()
  @IsString()
  taskId?: string;

  @IsOptional()
  @IsString()
  eventId?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Invalid reminder time.' })
  reminderTime?: string;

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
