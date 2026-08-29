import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam } from './tool-io';

const VALID_LOCALES = ['en', 'sr'] as const;
type Locale = (typeof VALID_LOCALES)[number];

@Injectable()
export class UiSwitchLocaleTool implements AgentTool {
  readonly name: AgentToolName = 'ui_switch_locale';
  readonly description = 'Switches the app language. Supported locales: en (English), sr (Serbian).';
  readonly parameters = 'locale (required — "en" or "sr")';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const locale = asString(input.locale) as Locale | undefined;
    if (!locale || !VALID_LOCALES.includes(locale)) return missingParam('Switch locale', 'locale ("en" or "sr")');
    return {
      ok: true,
      summary: `Switched language to ${locale === 'sr' ? 'Serbian' : 'English'}.`,
      observation: `App language set to ${locale}.`,
      uiAction: { type: 'switch_locale', locale },
    };
  }
}
