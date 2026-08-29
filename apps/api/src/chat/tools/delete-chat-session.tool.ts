import { Inject, Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CHAT_REPOSITORY, type ChatRepository } from '../chat-repository.interface';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

/**
 * Deletes one of the user's chat sessions. Uses the repository directly (not ChatService) to avoid
 * a circular dependency: ChatService → orchestrator → tool registry → this tool.
 */
@Injectable()
export class DeleteChatSessionTool implements AgentTool {
  readonly name: AgentToolName = 'delete_chat_session';
  readonly description =
    'Permanently deletes one of the user\'s chat/voice conversation sessions from history. Destructive — only call after the user explicitly confirms.';
  readonly parameters = 'session_id (required): id of the chat session to delete.';

  constructor(@Inject(CHAT_REPOSITORY) private readonly repo: ChatRepository) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const sessionId = asString(input.session_id);
    if (!sessionId) return missingParam('Delete chat session', 'session_id');
    try {
      const deleted = await this.repo.deleteSession(sessionId, ctx.userId);
      if (deleted === 0) {
        return { ok: false, summary: 'Chat session not found.', observation: `Error: no chat session id=${sessionId} for this user.` };
      }
      return {
        ok: true,
        summary: 'Deleted chat session.',
        observation: `Success: deleted chat session id=${sessionId}.`,
      };
    } catch (error) {
      return toToolError('Delete chat session', error);
    }
  }
}
