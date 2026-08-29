import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

/**
 * Fills MANY form fields in one call. Preferred over repeated ui_fill_field when several fields are
 * known up front — the agent loop is capped at a few tool turns per message, so batching lets the
 * whole form fill in a single turn instead of dropping the fields that don't fit.
 */
@Injectable()
export class UiFillFieldsTool implements AgentTool {
  readonly name: AgentToolName = 'ui_fill_fields';
  readonly description =
    'Fills several fields of the currently-open form at once. Prefer this over multiple ui_fill_field calls when you know more than one field.';
  readonly parameters =
    'fields (object) — a map of field name to string value, e.g. {"title":"Report","priority":"high","dueDate":"2026-09-01T09:00:00+02:00"}. Same field names as ui_fill_field.';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const raw = input.fields;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { ok: false, summary: 'fields object required.', observation: 'Error: "fields" must be an object mapping field name to value.' };
      }
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
        if (typeof value === 'string') fields[key] = value;
        else if (typeof value === 'number' || typeof value === 'boolean') fields[key] = String(value);
      }
      const names = Object.keys(fields);
      if (names.length === 0) {
        return { ok: false, summary: 'No fields.', observation: 'Error: provide at least one field with a string value.' };
      }
      return {
        ok: true,
        summary: `Filled ${names.length} field(s).`,
        observation:
          `Dispatched fill of ${names.length} field(s) [${names.join(', ')}] to the open form. ` +
          `Verify from the CURRENT VIEW before claiming success.`,
        uiAction: { type: 'fill_fields', fields },
      };
    } catch (error) {
      return toToolError('Fill fields', error);
    }
  }
}
