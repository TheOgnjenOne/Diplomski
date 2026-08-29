import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { CHAT_MESSAGE_MAX_LENGTH } from '@aph/types';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty({ message: 'Message is required.' })
  @MaxLength(CHAT_MESSAGE_MAX_LENGTH, {
    message: `Message may be at most ${CHAT_MESSAGE_MAX_LENGTH} characters.`,
  })
  content!: string;

  @IsOptional()
  @IsString()
  @IsIn(['en', 'sr'])
  locale?: string;

  /** Snapshot of what the user currently sees on screen — injected from the FE page context store. */
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  pageContext?: string;
}
