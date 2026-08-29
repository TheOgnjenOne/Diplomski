import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

const HOUR_PX_MIN = 48;
const HOUR_PX_MAX = 128;

@Injectable()
export class UiSetCalendarZoomTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_calendar_zoom';
  readonly description = `Sets the calendar time-grid zoom to an exact pixel value (${HOUR_PX_MIN}–${HOUR_PX_MAX}px per hour). Prefer this over repeated ui_zoom_calendar calls.`;
  readonly parameters = `px (required — number between ${HOUR_PX_MIN} and ${HOUR_PX_MAX})`;

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const raw = input.px;
      const px = typeof raw === 'number' ? raw : typeof raw === 'string' ? parseInt(raw, 10) : NaN;
      if (isNaN(px)) return { ok: false, summary: 'Set zoom failed.', observation: 'Parameter "px" must be a number.' };
      const clamped = Math.max(HOUR_PX_MIN, Math.min(HOUR_PX_MAX, px));
      return {
        ok: true,
        summary: `Calendar zoom set to ${clamped}px/hr.`,
        observation: `Calendar zoom level set to ${clamped}px per hour.`,
        uiAction: { type: 'calendar_zoom_set', px: clamped },
      };
    } catch (error) {
      return toToolError('Set calendar zoom', error);
    }
  }
}
