import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiSubmitFormTool implements AgentTool {
  readonly name: AgentToolName = 'ui_submit_form';
  readonly description =
    'Submits the currently-open form dialog (saves the event or task). Call after ui_fill_field when the user confirms they are done.';
  readonly parameters = '(no parameters)';

  async execute(): Promise<AgentToolResult> {
    try {
      return {
        ok: true,
        summary: 'Form submitted.',
        observation: 'Form submitted successfully.',
        uiAction: { type: 'submit_form' },
      };
    } catch (error) {
      return toToolError('Submit form', error);
    }
  }
}
