import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateChatSessionDto {
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Session title may be at most 100 characters.' })
  title?: string;
}
