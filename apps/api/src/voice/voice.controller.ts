import { Controller, Header, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { VoiceToken } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VoiceTokenService } from './voice-token.service';

@Controller('voice')
@UseGuards(JwtAuthGuard)
export class VoiceController {
  constructor(private readonly tokens: VoiceTokenService) {}

  /** One token per connection attempt; limited more tightly because every token can cost quota. */
  @Post('token')
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  @Header('Cache-Control', 'no-store')
  createToken(): Promise<VoiceToken> {
    return this.tokens.create();
  }
}
