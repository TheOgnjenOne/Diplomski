import type { Provider } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AI_AGENT_STRATEGY } from './agent-strategy.interface';
import { MockAgentStrategy } from './mock-agent.strategy';
import { ClaudeCliAgentStrategy } from './claude-cli-agent.strategy';
import { GeminiAgentStrategy } from './gemini-agent.strategy';

/**
 * Binds the AI strategy chosen by AI_PROVIDER. "mock" (default) needs no credentials;
 * "gemini" hits the Google Gemini HTTP API (fast, free-tier key); "claude-cli" drives the local
 * Claude subscription. Anything else — or a misconfigured provider — falls back to mock with a warning.
 */
export const aiAgentStrategyProvider: Provider = {
  provide: AI_AGENT_STRATEGY,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const logger = new Logger('AiAgentStrategy');
    const provider = config.get<string>('AI_PROVIDER', 'mock');

    if (provider === 'gemini') {
      const apiKey = config.get<string>('GEMINI_API_KEY');
      const model = config.get<string>('GEMINI_MODEL', 'gemini-3.6-flash');
      if (!apiKey) {
        logger.warn('AI_PROVIDER=gemini but GEMINI_API_KEY is missing — falling back to mock.');
        return new MockAgentStrategy();
      }
      logger.log(`AI provider: gemini (model ${model}).`);
      return new GeminiAgentStrategy(model, apiKey);
    }

    if (provider === 'claude-cli') {
      const model = config.get<string>('AI_MODEL', 'claude-sonnet-4-6');
      logger.log(`AI provider: claude-cli (model ${model}).`);
      return new ClaudeCliAgentStrategy(model);
    }

    if (provider !== 'mock') {
      logger.warn(`Unknown AI_PROVIDER "${provider}" — falling back to mock.`);
    }
    return new MockAgentStrategy();
  },
};
