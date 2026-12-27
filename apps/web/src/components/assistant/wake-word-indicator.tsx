'use client';

import { cn } from '@aph/ui';
import { motion, useMotionValue } from 'framer-motion';
import { Ear, Keyboard, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';
import { formatCombo } from '@/lib/voice/hotkey';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore, type WakeWordIssue } from '@/stores/voice.store';

/** Saved drag offset, so the badge stays where the user parked it. */
const POSITION_KEY = 'aph-wake-badge-pos';
/** Hidden for the rest of the tab session after the user dismisses it. */
const HIDDEN_KEY = 'aph-wake-badge-hidden';
/** Keyboard nudge step (Shift for a bigger jump) — drag isn't keyboard-operable on its own. */
const NUDGE_PX = 16;
const NUDGE_PX_LARGE = 64;
/** Keep at least this much of the badge on screen after a drag or a window resize. */
const EDGE_MARGIN = 8;
/**
 * The confirmation is only useful for a moment. Show it when the listener arms, then get out
 * of the way — a badge parked over the page forever is clutter. Problems stay up, since those
 * need the user to do something.
 */
const CONFIRM_VISIBLE_MS = 6000;

const ISSUE_KEY: Record<WakeWordIssue, string> = {
  'mic-blocked': 'voice.wakeWord.micBlocked',
  'mic-busy': 'voice.wakeWord.micBusy',
  network: 'voice.wakeWord.network',
  unsupported: 'voice.wakeWord.unsupported',
};

interface Point {
  x: number;
  y: number;
}

function readStoredPosition(): Point {
  try {
    const raw = localStorage.getItem(POSITION_KEY);
    if (!raw) return { x: 0, y: 0 };
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' && parsed !== null &&
      typeof (parsed as Point).x === 'number' && typeof (parsed as Point).y === 'number'
    ) {
      return { x: (parsed as Point).x, y: (parsed as Point).y };
    }
  } catch {
    // Corrupt or unavailable storage — fall back to the default corner.
  }
  return { x: 0, y: 0 };
}

function storePosition(point: Point): void {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify(point));
  } catch {
    // Storage disabled — the badge just won't remember where it was dropped.
  }
}

/**
 * Small "the wake word is armed" badge, anchored bottom-left but draggable anywhere and
 * dismissible — it sits over page content, so the user has to be able to get it out of the way.
 */
export function WakeWordIndicator() {
  const t = useT();
  const wakeWord = usePreferencesStore((s) => s.wakeWord);
  const activation = usePreferencesStore((s) => s.voiceActivation);
  const pushToTalkKey = usePreferencesStore((s) => s.pushToTalkKey);
  const badgeEnabled = usePreferencesStore((s) => s.wakeWordBadge);
  const pushToTalk = activation === 'push-to-talk';
  const listening = useVoiceStore((s) => s.wakeWordListening);
  const issue = useVoiceStore((s) => s.wakeWordIssue);
  const held = useVoiceStore((s) => s.pushToTalkHeld);

  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [dismissed, setDismissed] = useState(true); // Assume hidden until storage is read.
  const [ready, setReady] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  // "It's listening" auto-hides; "it can't listen" stays until it's fixed.
  useEffect(() => {
    // Push-to-talk has nothing running in the background, so the hint is simply shown once
    // on arrival to remind the user which key to hold.
    const armed = pushToTalk || listening;
    if (!armed || issue) {
      setConfirmVisible(false);
      return;
    }
    setConfirmVisible(true);
    const timer = window.setTimeout(() => setConfirmVisible(false), CONFIRM_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [pushToTalk, listening, issue]);

  // Restore the saved spot on mount. Reading storage during render would break SSR.
  useEffect(() => {
    const saved = readStoredPosition();
    x.set(saved.x);
    y.set(saved.y);
    let hidden = false;
    try {
      hidden = sessionStorage.getItem(HIDDEN_KEY) === '1';
    } catch {
      hidden = false;
    }
    setDismissed(hidden);
    setReady(true);
  }, [x, y]);

  /** Pull the badge back into view — after a drag, a nudge, or the window getting smaller. */
  const clampIntoView = useCallback(() => {
    const el = ref.current;
    if (!el) return { x: x.get(), y: y.get() };
    const rect = el.getBoundingClientRect();
    const currentX = x.get();
    const currentY = y.get();
    // Where the element would sit with no offset at all.
    const baseLeft = rect.left - currentX;
    const baseTop = rect.top - currentY;
    const minX = EDGE_MARGIN - baseLeft;
    const maxX = window.innerWidth - rect.width - EDGE_MARGIN - baseLeft;
    const minY = EDGE_MARGIN - baseTop;
    const maxY = window.innerHeight - rect.height - EDGE_MARGIN - baseTop;
    const next = {
      x: Math.min(Math.max(currentX, minX), Math.max(minX, maxX)),
      y: Math.min(Math.max(currentY, minY), Math.max(minY, maxY)),
    };
    x.set(next.x);
    y.set(next.y);
    return next;
  }, [x, y]);

  useEffect(() => {
    if (!ready) return;
    const onResize = (): void => storePosition(clampIntoView());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [ready, clampIntoView]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? NUDGE_PX_LARGE : NUDGE_PX;
      const moves: Record<string, Point> = {
        ArrowLeft: { x: -step, y: 0 },
        ArrowRight: { x: step, y: 0 },
        ArrowUp: { x: 0, y: -step },
        ArrowDown: { x: 0, y: step },
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      x.set(x.get() + move.x);
      y.set(y.get() + move.y);
      storePosition(clampIntoView());
    },
    [x, y, clampIntoView],
  );

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(HIDDEN_KEY, '1');
    } catch {
      // Nothing to persist — it will come back on the next render pass, which is acceptable.
    }
  }, []);

  // Holding the key must always show something, even after the hint has timed out and even if
  // the badge was dismissed: pressing and getting no feedback at all is what "it doesn't work"
  // feels like, whether or not the session behind it is fine.
  if (held) {
    if (!ready) return null;
  } else {
    if (!badgeEnabled || dismissed || !ready) return null;
    // Nothing worth covering the page for: no problem, and the "armed" confirmation has had
    // its few seconds.
    if (!issue && !confirmVisible) return null;
  }

  const label = held
    ? t('voice.wakeWord.pushToTalkHeld').replace('{key}', formatCombo(pushToTalkKey))
    : issue
      ? t(ISSUE_KEY[issue])
      : pushToTalk
        ? t('voice.wakeWord.pushToTalkHint').replace('{key}', formatCombo(pushToTalkKey))
        : t('voice.wakeWord.listening').replace('{word}', wakeWord);

  return (
    <motion.div
      ref={ref}
      drag
      dragMomentum={false}
      onDragEnd={() => storePosition(clampIntoView())}
      style={{ x, y }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      role="status"
      tabIndex={0}
      onKeyDown={onKeyDown}
      title={t('voice.wakeWord.dragHint')}
      className={cn(
        'fixed bottom-6 left-4 z-[200] flex max-w-[calc(100vw-2rem)] cursor-grab items-center gap-2',
        'rounded-full border border-border/70 bg-elevated/90 py-1.5 pl-3 pr-1.5 text-[11px] text-muted',
        'shadow-lg backdrop-blur-sm select-none active:cursor-grabbing',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60 sm:left-6',
      )}
    >
      {held ? (
        <span className="relative flex size-2 shrink-0">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal/60" />
          <span className="relative inline-flex size-2 rounded-full bg-signal" />
        </span>
      ) : issue ? (
        <WifiOff className="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
      ) : pushToTalk ? (
        <Keyboard className="size-3.5 shrink-0 text-signal" aria-hidden="true" />
      ) : (
        <>
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-signal/60" />
            <span className="relative inline-flex size-2 rounded-full bg-signal" />
          </span>
          <Ear className="size-3.5 shrink-0 text-signal" aria-hidden="true" />
        </>
      )}
      <span className="truncate">{label}</span>
      <button
        type="button"
        onClick={dismiss}
        onPointerDown={(e) => e.stopPropagation()} // Don't start a drag from the close button.
        aria-label={t('voice.wakeWord.hide')}
        title={t('voice.wakeWord.hide')}
        className="shrink-0 rounded-full p-1 text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal/60"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </motion.div>
  );
}
