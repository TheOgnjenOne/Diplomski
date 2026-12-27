import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CHAT_REPOSITORY, type ChatRepository } from './chat-repository.interface';

/** Spec §7: chat history is retained for 30 days. */
const RETENTION_DAYS = 30;

/**
 * Daily sweep that drops chat sessions older than the retention window (messages cascade).
 * Reuses the @nestjs/schedule infrastructure introduced for the reminder scheduler in slice 4.
 */
@Injectable()
export class ChatRetentionService {
  private readonly logger = new Logger('ChatRetention');

  constructor(@Inject(CHAT_REPOSITORY) private readonly repo: ChatRepository) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async purgeExpired(): Promise<void> {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    try {
      const deleted = await this.repo.deleteOlderThan(cutoff);
      if (deleted > 0) this.logger.log(`Expired chat sessions deleted: ${deleted}.`);
    } catch (error) {
      this.logger.error('Deleting expired chat sessions failed.', error as Error);
    }
  }
}
