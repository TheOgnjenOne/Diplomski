'use client';

import { CHAT_MESSAGE_MAX_LENGTH } from '@aph/types';
import { Textarea, cn } from '@aph/ui';
import { Loader2, Mic, Send } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { useSpeechRecognition } from '@/hooks/use-speech-recognition';
import { useT } from '@/lib/i18n';

export function ChatComposer({ onSend, busy }: { onSend: (text: string) => void; busy: boolean }) {
  const [value, setValue] = useState('');
  const { supported, listening, start, stop } = useSpeechRecognition(setValue);
  const t = useT();

  const overLimit = value.length > CHAT_MESSAGE_MAX_LENGTH;
  const canSend = value.trim().length > 0 && !busy && !overLimit;

  const submit = (): void => {
    if (!canSend) return;
    if (listening) stop();
    onSend(value.trim());
    setValue('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-surface/70 p-2 backdrop-blur">
      <Textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={t('chat.composerPlaceholder')}
        rows={2}
        className="resize-none border-0 bg-transparent px-2 focus-visible:ring-0"
      />
      <div className="flex items-center justify-between gap-2 px-1 pt-1">
        <span className={cn('font-mono text-[0.7rem]', overLimit ? 'text-danger' : 'text-muted/60')}>
          {value.length}/{CHAT_MESSAGE_MAX_LENGTH}
        </span>
        <div className="flex items-center gap-1.5">
          {supported && (
            <button
              type="button"
              onClick={listening ? stop : start}
              aria-label={listening ? t('chat.stopDictation') : t('chat.voiceInput')}
              className={cn(
                'flex size-9 items-center justify-center rounded-xl transition-colors',
                listening
                  ? 'animate-pulse bg-danger/15 text-danger'
                  : 'text-muted hover:bg-elevated hover:text-foreground',
              )}
            >
              <Mic className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label={t('chat.sendMessage')}
            className="flex size-9 items-center justify-center rounded-xl bg-signal text-background transition-opacity disabled:opacity-40"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
