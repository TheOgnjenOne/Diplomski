import { Module } from '@nestjs/common';
import { VoiceController } from './voice.controller';
import { VoiceTokenService } from './voice-token.service';

@Module({
  controllers: [VoiceController],
  providers: [VoiceTokenService],
})
export class VoiceModule {}
