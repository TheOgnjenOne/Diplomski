import { Inject, Injectable } from '@nestjs/common';
import { AGENT_TOOLS, type AgentTool } from './agent-tool.interface';

/**
 * Registry (lookup-by-name) over the injected tool set — the loop resolves a model-named
 * tool here, and the prompt's tool catalog is rendered from the same source of truth.
 * Adding a tool means binding one class to AGENT_TOOLS; nothing else changes.
 */
@Injectable()
export class AgentToolRegistry {
  private readonly byName: Map<string, AgentTool>;

  constructor(@Inject(AGENT_TOOLS) tools: AgentTool[]) {
    this.byName = new Map(tools.map((tool) => [tool.name, tool]));
  }

  get(name: string): AgentTool | undefined {
    return this.byName.get(name);
  }

  /** The catalog injected into the system prompt so the model knows what it may call. */
  catalog(): string {
    return [...this.byName.values()]
      .map((tool) => `- ${tool.name}: ${tool.description} Parametri: ${tool.parameters}`)
      .join('\n');
  }
}
