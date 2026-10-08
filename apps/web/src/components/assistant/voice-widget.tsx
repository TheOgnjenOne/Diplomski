'use client';

import type { AgentAction } from '@aph/types';
import { cn } from '@aph/ui';
import { AnimatePresence, motion, useDragControls, type TargetAndTransition, type Transition } from 'framer-motion';
import { ChevronDown, ChevronUp, GripHorizontal, PhoneOff, Wrench } from 'lucide-react';
import { useState } from 'react';
import { ActionChip } from '@/components/chat/action-chip';
import { useT } from '@/lib/i18n';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore } from '@/stores/voice.store';
import { formatCombo } from '@/lib/voice/hotkey';
import { TONE_COLOR } from '@/lib/voice/tone';
import type { VoiceLine, VoiceStatus } from '@/hooks/use-gemini-live';

type WidgetStatus = Exclude<VoiceStatus, 'idle'>;

interface VoiceWidgetProps {
  status: WidgetStatus;
  errorMessage: string | null;
  lines: VoiceLine[];
  liveUser: string;
  liveModel: string;
  actions: AgentAction[];
  activeTool: string | null;
  onClose: () => void;
}

/** Translation keys, not literals: the panel is visible in both languages. */
const STATUS_KEY: Record<WidgetStatus, string> = {
  connecting: 'voice.widget.connecting',
  listening: 'voice.widget.listening',
  speaking: 'voice.widget.speaking',
  error: 'voice.widget.error',
};

const ORB_STYLE: Record<WidgetStatus, string> = {
  connecting: 'border-2 border-signal/25 border-t-signal',
  listening: 'bg-signal shadow-[0_0_30px_-4px] shadow-signal/60',
  speaking: 'bg-foreground/85 shadow-[0_0_26px_-4px] shadow-foreground/30',
  error: 'bg-danger/60',
};

const ORB_MOTION: Record<WidgetStatus, { animate: TargetAndTransition; transition: Transition }> = {
  connecting: { animate: { rotate: 360 }, transition: { repeat: Infinity, duration: 1.1, ease: 'linear' } },
  listening: { animate: { scale: [1, 1.16, 1] }, transition: { repeat: Infinity, duration: 1.3, ease: 'easeInOut' } },
  speaking: { animate: { scale: [1, 1.08, 1], opacity: [0.75, 1, 0.75] }, transition: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' } },
  error: { animate: { scale: 1 }, transition: { duration: 0.2 } },
};

const WL = 700;   // wavelength in px
const WL_CYCLES = 6; // path covers 6 cycles → seamless loop by shifting -WL

/** Build a cubic-bezier sine-wave SVG path for the given amplitude, centred in a (WL*WL_CYCLES × H) canvas. */
function buildWavePath(amp: number): string {
  const cy = amp + 4; // vertical centre with 4px breathing room
  let d = `M 0,${cy}`;
  for (let c = 0; c < WL_CYCLES; c++) {
    const bx = c * WL;
    d += ` C ${bx + WL * 0.25},${cy - amp} ${bx + WL * 0.75},${cy + amp} ${bx + WL},${cy}`;
  }
  return d;
}

interface WaveLayerProps {
  top: number;
  amp: number;
  dur: number;
  strokeW: number;
  opacity: number;
  scaleY: number;
  speedMult: number;
  strokeColor: string;
}

function WaveLayer({ top, amp, dur, strokeW, opacity, scaleY, speedMult, strokeColor }: WaveLayerProps) {
  const H = amp * 2 + 8;
  const d = buildWavePath(amp);
  return (
    <motion.div
      className="absolute left-0"
      style={{ top: `${top}%`, marginTop: -(H / 2) }}
      animate={{ opacity, scaleY }}
      transition={{
        opacity: { duration: 1.2, ease: 'easeInOut' },
        scaleY: { duration: 0.15, ease: 'easeOut' },
      }}
    >
      <motion.div
        animate={{ x: [0, -WL] }}
        transition={{ duration: dur * speedMult, repeat: Infinity, ease: 'linear', repeatType: 'loop' }}
      >
        <svg width={WL * WL_CYCLES} height={H} style={{ display: 'block', overflow: 'visible' }}>
          <path
            d={d}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeW}
            style={{ transition: 'stroke 0.8s ease' }}
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}

/** The wave definitions — each row is one flowing sine line across the screen. */
const WAVES: { top: number; amp: number; dur: number; strokeW: number; weight: number }[] = [
  { top: 14, amp: 16, dur: 28, strokeW: 1.5, weight: 0.9 },
  { top: 29, amp: 28, dur: 18, strokeW: 2.5, weight: 1.0 },
  { top: 46, amp: 12, dur: 35, strokeW: 1,   weight: 0.6 },
  { top: 63, amp: 22, dur: 22, strokeW: 2,   weight: 0.8 },
  { top: 80, amp: 34, dur: 14, strokeW: 3,   weight: 0.7 },
];

/** Full-page sine-wave background — reacts to mic volume and AI tone. */
export function VoiceBackground({ status }: { status: WidgetStatus }) {
  const { micVolume, lastTone } = useVoiceStore();
  const isSpeaking = status === 'speaking';
  const isListening = status === 'listening';

  const base = isSpeaking ? 0.55 : isListening ? 0.28 : 0.08;
  const baseScaleY = isSpeaking ? 1.6 : isListening ? 1.0 : 0.5;
  const speedMult = isSpeaking ? 0.5 : isListening ? 1.0 : 1.8;

  // Mic volume (0–1 normalised) boosts wave amplitude while listening
  const scaleY = isListening
    ? baseScaleY + micVolume * 2.0
    : isSpeaking
    ? baseScaleY + micVolume * 0.4
    : baseScaleY;

  const strokeColor = TONE_COLOR[lastTone];

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {WAVES.map((w, i) => (
        <WaveLayer
          key={i}
          top={w.top}
          amp={w.amp}
          dur={w.dur}
          strokeW={w.strokeW}
          opacity={base * w.weight}
          scaleY={scaleY}
          speedMult={speedMult}
          strokeColor={strokeColor}
        />
      ))}
    </div>
  );
}

export function VoiceWidget(props: VoiceWidgetProps) {
  const { status, errorMessage, lines, liveUser, liveModel, actions, activeTool, onClose } = props;
  const [minimized, setMinimized] = useState(false);
  const t = useT();
  const { voiceBgMode, voiceActivation, pushToTalkKey } = usePreferencesStore();
  const held = useVoiceStore((s) => s.pushToTalkHeld);
  const dragControls = useDragControls();

  /**
   * In push-to-talk the mic is muted between holds, so "Listening…" is a lie the rest of the
   * time — the panel looked identical whether or not anything was being sent, which is why a
   * released key felt like a broken one.
   */
  const idleHold = voiceActivation === 'push-to-talk' && !held && status !== 'connecting';

  const entries: VoiceLine[] = [...lines];
  if (liveUser) entries.push({ role: 'user', text: liveUser });
  if (liveModel) entries.push({ role: 'assistant', text: liveModel });
  const visibleLines = entries.slice(-3);
  const visibleActions = actions.slice(-3);
  const working = activeTool !== null;

  return (
    <motion.aside
      drag
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0.1}
      whileDrag={{ scale: 1.02, boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.97 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'fixed bottom-6 left-4 z-40 w-[21rem] max-w-[calc(100vw-2rem)] rounded-2xl border bg-surface/95 shadow-2xl shadow-black/40 backdrop-blur-xl sm:left-6',
        working ? 'border-signal/50 ai-glow' : 'border-border',
      )}
      role="status"
      aria-label={t('voice.widget.panelLabel')}
    >
      {/* Voice background effect (aura mode — expanded glow rings around the widget) */}
      {voiceBgMode === 'aura' && (
        <motion.span
          className="pointer-events-none absolute inset-0 -z-10 rounded-2xl"
          animate={{
            boxShadow: status === 'listening'
              ? ['0 0 0 0px hsl(var(--signal)/0.3)', '0 0 0 16px hsl(var(--signal)/0)', '0 0 0 0px hsl(var(--signal)/0.3)']
              : status === 'speaking'
              ? ['0 0 0 0px hsl(var(--signal)/0.15)', '0 0 0 24px hsl(var(--signal)/0)', '0 0 0 0px hsl(var(--signal)/0.15)']
              : '0 0 0 0px hsl(var(--signal)/0)',
          }}
          transition={{ repeat: Infinity, duration: status === 'listening' ? 1.5 : 2.8, ease: 'easeOut' }}
        />
      )}

      {/* Drag handle bar */}
      <div
        className="flex cursor-grab items-center justify-center py-1.5 active:cursor-grabbing"
        title={t('voice.widget.dragHint')}
        onPointerDown={(e) => dragControls.start(e)}
      >
        <GripHorizontal className="size-4 text-muted/40" />
      </div>

      <div className="px-3 pb-3">
        <div className="flex items-center gap-3">
          <div className="relative flex size-10 shrink-0 items-center justify-center">
            {status === 'listening' && (
              <span className="absolute inset-0 animate-ping rounded-full bg-signal/20 [animation-duration:2s]" />
            )}
            <motion.div
              key={working ? 'working' : status}
              animate={working ? { rotate: 360 } : ORB_MOTION[status].animate}
              transition={
                working
                  ? { repeat: Infinity, duration: 0.9, ease: 'linear' }
                  : ORB_MOTION[status].transition
              }
              className={cn(
                'size-10 rounded-full',
                working ? 'border-2 border-signal/30 border-t-signal' : ORB_STYLE[status],
              )}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className={cn('truncate text-sm font-semibold', status === 'error' && 'text-danger')}>
              {working
                ? t('voice.widget.working')
                : idleHold && status === 'listening'
                  ? t('voice.widget.micOff')
                  : t(STATUS_KEY[status])}
            </p>
            <p className="truncate font-mono text-[0.65rem] text-muted">
              {working
                ? activeTool
                : idleHold && status !== 'error'
                  ? t('voice.widget.holdToTalk').replace('{key}', formatCombo(pushToTalkKey))
                  : t('voice.widget.subtitle')}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMinimized((m) => !m)}
              title={minimized ? t('voice.widget.expand') : t('voice.widget.minimize')}
              aria-label={minimized ? t('voice.widget.expandPanel') : t('voice.widget.minimizePanel')}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground"
            >
              {minimized ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              title={t('voice.widget.endSession')}
              aria-label={t('voice.widget.endSession')}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger transition-colors hover:bg-danger/20"
            >
              <PhoneOff className="size-4" />
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {!minimized && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              {status === 'error' && errorMessage && (
                <p className="mt-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                  {errorMessage}
                </p>
              )}

              {visibleLines.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-border/60 pt-2">
                  {visibleLines.map((line, i) => (
                    <p
                      key={`${line.role}-${i}-${line.text.slice(0, 12)}`}
                      className={cn(
                        'line-clamp-2 text-xs leading-snug',
                        line.role === 'user' ? 'text-muted' : 'text-foreground/90',
                      )}
                    >
                      <span className="font-mono text-[0.6rem] uppercase tracking-wider text-muted/70">
                        {line.role === 'user' ? t('voice.widget.you') : t('voice.widget.ai')}
                      </span>
                      {line.text}
                    </p>
                  ))}
                </div>
              )}

              {visibleActions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
                  <AnimatePresence initial={false}>
                    {visibleActions.map((action, i) => (
                      <motion.span
                        key={`${action.tool}-${i}-${action.summary}`}
                        initial={{ opacity: 0, scale: 0.9, y: 4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <ActionChip action={action} />
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}
