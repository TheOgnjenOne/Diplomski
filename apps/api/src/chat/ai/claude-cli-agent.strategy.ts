import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { tmpdir } from 'node:os';
import { Logger } from '@nestjs/common';
import type { AgentRequest, AiAgentStrategy } from './agent-strategy.interface';

const TIMEOUT_MS = 120_000;

/**
 * Drives the local Claude subscription CLI (ambient ~/.claude login — no API key, no token).
 * The full prompt is piped via stdin so dashes/newlines in user data are never parsed as flags;
 * only the model name (a safe bare token) is an argument. Output is read as `stream-json` so the
 * orchestrator gets genuine text deltas. Runs in a temp cwd to avoid loading project context.
 */
export class ClaudeCliAgentStrategy implements AiAgentStrategy {
  private readonly logger = new Logger('ClaudeCliAgent');

  constructor(private readonly model: string) {}

  async *stream(req: AgentRequest): AsyncIterable<string> {
    const proc = spawn(
      'claude',
      [
        '--print',
        '--model',
        this.model,
        '--output-format',
        'stream-json',
        '--include-partial-messages',
        '--verbose',
        // This process only ever needs to emit text/JSON — it must never get host tool access.
        '--tools',
        '',
      ],
      { cwd: tmpdir(), shell: true },
    );
    proc.stdin.write(req.prompt);
    proc.stdin.end();

    const queue: string[] = [];
    const stderr: string[] = [];
    let wake: (() => void) | null = null;
    let finished = false;
    let failure: Error | null = null;
    const signal = () => {
      wake?.();
      wake = null;
    };

    const rl = createInterface({ input: proc.stdout });
    rl.on('line', (line) => {
      const delta = parseDelta(line);
      if (delta) {
        queue.push(delta);
        signal();
      }
    });
    proc.stderr.on('data', (chunk) => stderr.push(String(chunk)));
    proc.on('error', (err) => {
      failure = new Error(`claude CLI failed to start: ${err.message}`);
      finished = true;
      signal();
    });
    proc.on('close', (code) => {
      if (code !== 0 && queue.length === 0) {
        failure = new Error(`claude CLI error (code ${code}): ${stderr.join('').slice(0, 400)}`);
      }
      finished = true;
      signal();
    });

    const timer = setTimeout(() => {
      failure = new Error(`claude CLI timed out after ${TIMEOUT_MS / 1000}s`);
      proc.kill();
      finished = true;
      signal();
    }, TIMEOUT_MS);

    try {
      while (true) {
        if (queue.length) {
          yield queue.shift() as string;
          continue;
        }
        if (finished) {
          if (failure) throw failure;
          return;
        }
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
      }
    } finally {
      clearTimeout(timer);
      rl.close();
      if (!proc.killed) proc.kill();
    }
  }
}

/** Extracts the text from a `content_block_delta` NDJSON line; null for every other event. */
function parseDelta(line: string): string | null {
  if (!line.trim()) return null;
  try {
    const event = JSON.parse(line) as {
      type?: string;
      event?: { type?: string; delta?: { type?: string; text?: string } };
    };
    if (
      event.type === 'stream_event' &&
      event.event?.type === 'content_block_delta' &&
      event.event.delta?.type === 'text_delta'
    ) {
      return event.event.delta.text ?? null;
    }
  } catch {
    // Non-JSON line (shouldn't happen with stream-json) — ignore.
  }
  return null;
}
