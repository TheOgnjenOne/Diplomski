import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { AGENT_TOOL_NAMES, CHAT_MESSAGE_MAX_LENGTH, CHAT_ROLES, type AgentToolName, type ChatRole } from '@aph/types';

class TranscriptActionDto {
  @IsIn(AGENT_TOOL_NAMES)
  tool!: AgentToolName;

  @IsBoolean()
  ok!: boolean;

  @IsString()
  @MaxLength(200)
  summary!: string;

  @IsOptional()
  @IsIn(['task', 'event', 'reminder'])
  entityKind?: 'task' | 'event' | 'reminder';

  @IsOptional()
  @IsString()
  entityId?: string;
}

class TranscriptMessageDto {
  @IsIn(CHAT_ROLES)
  role!: ChatRole;

  @IsString()
  @IsNotEmpty({ message: 'Transcript entry may not be empty.' })
  @MaxLength(CHAT_MESSAGE_MAX_LENGTH, {
    message: `Transcript entry may be at most ${CHAT_MESSAGE_MAX_LENGTH} characters.`,
  })
  content!: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TranscriptActionDto)
  actions?: TranscriptActionDto[];
}

/** One voice-mode exchange (user + assistant sides) persisted into the session history. */
export class AppendTranscriptDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => TranscriptMessageDto)
  messages!: TranscriptMessageDto[];
}
