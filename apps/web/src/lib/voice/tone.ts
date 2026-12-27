export type VoiceTone = 'success' | 'warning' | 'error' | 'neutral';

const SUCCESS_RE =
  /\b(done|added|created|scheduled|complete|success|great|perfect|set up|ready|updated|deleted|saved|moved|all set)\b/i;
const WARNING_RE =
  /\b(can't|cannot|unable|unfortunately|couldn't|not found|no results|sorry|i don't have|i can't|doesn't exist|no matching)\b/i;
const ERROR_RE =
  /\b(error|critical|denied|permission|crash|failed|broken|invalid|exception|something went wrong)\b/i;

export function detectTone(text: string): VoiceTone {
  if (!text) return 'neutral';
  if (ERROR_RE.test(text)) return 'error';
  if (WARNING_RE.test(text)) return 'warning';
  if (SUCCESS_RE.test(text)) return 'success';
  return 'neutral';
}

export const TONE_COLOR: Record<VoiceTone, string> = {
  neutral: 'hsl(var(--signal))',
  success: 'hsl(var(--mint))',
  warning: 'hsl(28 95% 58%)',
  error: 'hsl(var(--danger))',
};
