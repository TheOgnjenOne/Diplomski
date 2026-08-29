import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger('EmailService');
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    this.from = this.config.get<string>('SMTP_FROM') ?? 'AI Productivity Hub <no-reply@aph.local>';
    this.transport = this.buildTransport();
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    if (!this.transport) {
      this.logger.log(`[log-only, no SMTP] → ${to} | ${subject}`);
      return;
    }
    try {
      await this.transport.sendMail({ from: this.from, to, subject, text });
      this.logger.log(`Email sent to ${to}: "${subject}".`);
    } catch (error) {
      this.logger.error(`Email to ${to} failed.`, error as Error);
    }
  }

  private buildTransport(): Transporter | null {
    const host = this.config.get<string>('SMTP_HOST');
    if (!host) return null;
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    return createTransport({
      host,
      port: Number(this.config.get<string>('SMTP_PORT') ?? 587),
      secure: this.config.get<string>('SMTP_SECURE') === 'true',
      auth: user && pass ? { user, pass } : undefined,
    });
  }
}
