'use client';

import { cn } from '@aph/ui';
import { CheckCircle2, Ear, Keyboard, MicOff, Radio } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocale, useT } from '@/lib/i18n';
import {
  comboFromEvent,
  formatCombo,
  isModifierOnly,
  isSafeCombo,
} from '@/lib/voice/hotkey';
import { usePreferencesStore, type VoiceActivation } from '@/stores/preferences.store';
import { useVoiceStore, type WakeWordIssue } from '@/stores/voice.store';

/** Wake-word problems are stored as codes so they can be shown in the user's language. */
const ISSUE_KEY: Record<WakeWordIssue, string> = {
  'mic-blocked': 'voice.wakeWord.micBlocked',
  'mic-busy': 'voice.wakeWord.micBusy',
  network: 'voice.wakeWord.network',
  unsupported: 'voice.wakeWord.unsupported',
};

const MODES: { value: VoiceActivation; icon: typeof Ear; labelKey: string; descKey: string }[] = [
  {
    value: 'wake-word',
    icon: Radio,
    labelKey: 'settings.handsFree.modeWakeWord',
    descKey: 'settings.handsFree.modeWakeWordDesc',
  },
  {
    value: 'push-to-talk',
    icon: Keyboard,
    labelKey: 'settings.handsFree.modePush',
    descKey: 'settings.handsFree.modePushDesc',
  },
  {
    value: 'off',
    icon: MicOff,
    labelKey: 'settings.handsFree.modeOff',
    descKey: 'settings.handsFree.modeOffDesc',
  },
];

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60',
        checked ? 'bg-signal' : 'bg-border',
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block size-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  );
}

/**
 * "How voice starts without touching the mouse": the activation mode plus whatever that mode
 * needs — the keyword for the wake word, the hotkey for push-to-talk.
 */
export function HandsFreeCard() {
  const t = useT();
  const locale = useLocale();

  const activation = usePreferencesStore((s) => s.voiceActivation);
  const setActivation = usePreferencesStore((s) => s.setVoiceActivation);
  const aiName = usePreferencesStore((s) => s.aiName);
  const wakeWord = usePreferencesStore((s) => s.wakeWord);
  const setWakeWord = usePreferencesStore((s) => s.setWakeWord);
  const wakeWordBadge = usePreferencesStore((s) => s.wakeWordBadge);
  const setWakeWordBadge = usePreferencesStore((s) => s.setWakeWordBadge);
  const pushToTalkKey = usePreferencesStore((s) => s.pushToTalkKey);
  const setPushToTalkKey = usePreferencesStore((s) => s.setPushToTalkKey);

  const listening = useVoiceStore((s) => s.wakeWordListening);
  const issue = useVoiceStore((s) => s.wakeWordIssue);

  // Local draft so typing doesn't persist on every keystroke; Save gives real confirmation.
  const [draft, setDraft] = useState(wakeWord);
  const [saved, setSaved] = useState(false);
  useEffect(() => setDraft(wakeWord), [wakeWord]);
  const saveWakeWord = useCallback(() => {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === wakeWord) return;
    setWakeWord(trimmed);
    setSaved(true);
  }, [draft, wakeWord, setWakeWord]);

  // Hotkey recorder: while armed, the next real key combo becomes the push-to-talk key.
  const [recording, setRecording] = useState(false);
  const [rejected, setRejected] = useState(false);
  useEffect(() => {
    if (!recording) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') {
        setRecording(false);
        setRejected(false);
        return;
      }
      if (isModifierOnly(event.code)) return; // Still waiting for the real key.
      const combo = comboFromEvent(event);
      if (!isSafeCombo(combo)) {
        setRejected(true);
        return;
      }
      setPushToTalkKey(combo);
      setRejected(false);
      setRecording(false);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording, setPushToTalkKey]);

  const recognitionLanguage = locale === 'sr' ? 'Srpski (sr-RS)' : 'English (en-US)';

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-border bg-elevated p-4">
      <div>
        <p className="text-sm font-medium text-foreground">{t('settings.handsFree.title')}</p>
        <p className="text-xs text-muted">{t('settings.handsFree.description')}</p>
      </div>

      <div role="radiogroup" aria-label={t('settings.handsFree.title')} className="grid gap-2 sm:grid-cols-3">
        {MODES.map(({ value, icon: Icon, labelKey, descKey }) => {
          const selected = activation === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setActivation(value)}
              className={cn(
                'flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60',
                selected
                  ? 'border-signal/70 bg-signal/10'
                  : 'border-border bg-surface hover:border-border/80 hover:bg-surface/70',
              )}
            >
              <span className="flex items-center gap-2">
                <Icon className={cn('size-4', selected ? 'text-signal' : 'text-muted')} />
                <span className="text-sm font-medium text-foreground">{t(labelKey)}</span>
              </span>
              <span className="text-xs text-muted">{t(descKey)}</span>
            </button>
          );
        })}
      </div>

      {activation === 'wake-word' && (
        <div className="space-y-3 border-t border-border/60 pt-3">
          <div>
            <label htmlFor="wakeWord" className="mb-1.5 block text-xs font-medium text-muted">
              {t('settings.wakeWord.keyword')}
            </label>
            <div className="flex gap-2">
              <input
                id="wakeWord"
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setSaved(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveWakeWord();
                }}
                placeholder={t('settings.wakeWord.placeholder')}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted/50 focus:border-signal/60 focus:ring-1 focus:ring-signal/20"
              />
              <button
                type="button"
                onClick={saveWakeWord}
                disabled={!draft.trim() || draft.trim() === wakeWord}
                className="shrink-0 rounded-lg bg-signal px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60 disabled:opacity-40"
              >
                {t('common.save')}
              </button>
            </div>
            {saved && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-mint">
                <CheckCircle2 className="size-3.5" />
                {t('settings.wakeWord.saved').replace('{word}', wakeWord)}
              </p>
            )}
            <p className="mt-1.5 text-xs text-muted">
              {t('settings.wakeWord.hint').replaceAll('{name}', aiName)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {t('settings.wakeWord.language').replace('{language}', recognitionLanguage)}
            </p>
          </div>

          {/* Live listener state — a blocked mic otherwise looks identical to a working one. */}
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-border/70 bg-surface px-3 py-2 text-xs"
          >
            {issue ? (
              <>
                <span className="size-2 shrink-0 rounded-full bg-amber-500" />
                <span className="text-muted">{t(ISSUE_KEY[issue])}</span>
              </>
            ) : listening ? (
              <>
                <span className="relative flex size-2 shrink-0">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint/70" />
                  <span className="relative inline-flex size-2 rounded-full bg-mint" />
                </span>
                <span className="text-muted">{t('voice.wakeWord.listeningNow')}</span>
              </>
            ) : (
              <>
                <span className="size-2 shrink-0 rounded-full bg-border" />
                <span className="text-muted">{t('voice.wakeWord.starting')}</span>
              </>
            )}
          </div>
        </div>
      )}

      {activation === 'push-to-talk' && (
        <div className="space-y-2 border-t border-border/60 pt-3">
          <p className="text-xs font-medium text-muted">{t('settings.pushToTalk.hotkey')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <kbd className="rounded-md border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-foreground">
              {formatCombo(pushToTalkKey)}
            </kbd>
            <button
              type="button"
              onClick={() => {
                setRecording((on) => !on);
                setRejected(false);
              }}
              aria-pressed={recording}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60',
                recording
                  ? 'border-signal/70 bg-signal/10 text-signal'
                  : 'border-border bg-surface text-foreground hover:bg-surface/70',
              )}
            >
              {recording ? t('settings.pushToTalk.recording') : t('settings.pushToTalk.record')}
            </button>
          </div>
          <p className="text-xs text-muted">
            {recording
              ? t('settings.pushToTalk.recordHint')
              : t('settings.pushToTalk.holdHint').replace('{key}', formatCombo(pushToTalkKey))}
          </p>
          {rejected && (
            <p className="text-xs text-amber-500">{t('settings.pushToTalk.invalid')}</p>
          )}
        </div>
      )}

      {activation !== 'off' && (
        <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3">
          <div>
            <p className="text-sm text-foreground">{t('settings.wakeWord.showIndicator')}</p>
            <p className="text-xs text-muted">{t('settings.wakeWord.showIndicatorDesc')}</p>
          </div>
          <Toggle
            checked={wakeWordBadge}
            onChange={setWakeWordBadge}
            label={t('settings.wakeWord.showIndicator')}
          />
        </div>
      )}
    </div>
  );
}
