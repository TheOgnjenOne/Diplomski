import { Body, Controller, Delete, Get, HttpCode, Param, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import type { ChatMessage, ChatSession, ChatSessionDetail } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { ChatService } from './chat.service';
import { AppendTranscriptDto } from './dto/append-transcript.dto';
import { CreateChatSessionDto } from './dto/create-chat-session.dto';
import { SendMessageDto } from './dto/send-message.dto';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post('sessions')
  createSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateChatSessionDto,
  ): Promise<ChatSession> {
    return this.chat.createSession(user.id, dto);
  }

  @Get('sessions')
  listSessions(@CurrentUser() user: AuthenticatedUser): Promise<ChatSession[]> {
    return this.chat.listSessions(user.id);
  }

  @Get('sessions/:id')
  getSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ChatSessionDetail> {
    return this.chat.getSession(id, user.id);
  }

  @Delete('sessions/:id')
  @HttpCode(204)
  deleteSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.chat.deleteSession(id, user.id);
  }

  /** Persists one finished voice-mode exchange so spoken conversations live in the same history. */
  @Post('sessions/:id/transcript')
  appendTranscript(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: AppendTranscriptDto,
  ): Promise<ChatMessage[]> {
    return this.chat.appendTranscript(user.id, id, dto);
  }

  /**
   * Streams the assistant turn as NDJSON (one `ChatStreamEvent` per line). EventSource can't POST,
   * so the client reads this with fetch + a ReadableStream reader. The first event is pulled before
   * headers are sent so an unknown/foreign session still returns a clean 404, not a 200 stream.
   */
  @Post('sessions/:id/messages')
  async sendMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
    @Res() res: Response,
  ): Promise<void> {
    const stream = this.chat.sendMessage(user.id, id, dto.content, dto.locale, dto.pageContext);
    const first = await stream.next();

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') res.flushHeaders();

    try {
      let step = first;
      while (!step.done) {
        res.write(`${JSON.stringify(step.value)}\n`);
        step = await stream.next();
      }
    } catch {
      res.write(`${JSON.stringify({ type: 'error', message: 'Server error.' })}\n`);
    } finally {
      res.end();
    }
  }
}
