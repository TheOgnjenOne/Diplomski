import { CHAT_MESSAGE_MAX_LENGTH, type AgentAction, type TranscriptMessage } from '@aph/types';
import { appendTranscript, createChatSession } from '@/lib/api/chat';

/**
 * Buffers one voice exchange (user speech transcription, model speech transcription, executed
 * actions) and persists finished turns into a chat session in order, creating the session
 * lazily on the first exchange — spoken conversations land in history like written ones.
 */
export class VoiceTranscriptRecorder {
  private userText = '';
  private modelText = '';
  private actions: AgentAction[] = [];
  private sessionId: string | null = null;
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly onSaved?: (sessionId: string) => void) {}

  addUserText(text: string): void {
    this.userText += text;
  }

  addModelText(text: string): void {
    this.modelText += text;
  }

  addAction(action: AgentAction): void {
    this.actions.push(action);
  }

  /** Commits the buffered turn — fire-and-forget, but strictly ordered across turns. */
  flushTurn(): void {
    const messages = this.drain();
    if (messages.length === 0) return;
    this.queue = this.queue.then(() => this.persist(messages)).catch(() => undefined);
  }

  private drain(): TranscriptMessage[] {
    const user = this.userText.trim();
    const model = this.modelText.trim();
    const actions = this.actions;
    this.userText = '';
    this.modelText = '';
    this.actions = [];

    const clip = (text: string): string => text.slice(0, CHAT_MESSAGE_MAX_LENGTH);
    const messages: TranscriptMessage[] = [];
    if (user) messages.push({ role: 'user', content: clip(user) });
    // An interrupted reply can leave actions without spoken text — fall back to their summaries.
    const assistant = model || actions.map((a) => a.summary).join(' ');
    if (assistant) {
      messages.push({
        role: 'assistant',
        content: clip(assistant),
        actions: actions.length ? actions : undefined,
      });
    }
    return messages;
  }

  private async persist(messages: TranscriptMessage[]): Promise<void> {
    if (!this.sessionId) this.sessionId = (await createChatSession()).id;
    await appendTranscript(this.sessionId, messages);
    this.onSaved?.(this.sessionId);
  }
}
