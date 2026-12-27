'use client';

import { cn } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Eye, EyeOff, Layers, LogIn, Mic, Moon, Palette, Radio, ShieldCheck, Sparkles, Sun, Timer, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useChangePassword, useUpdateProfile } from '@/hooks/use-settings';
import { usePreferencesStore, type AppTheme, type VoiceName } from '@/stores/preferences.store';
import { HandsFreeCard } from '@/components/settings/hands-free-card';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { useT } from '@/lib/i18n';

type SettingsTab = 'profile' | 'security' | 'voice';


const TABS: { id: SettingsTab; labelKey: string; icon: React.ElementType }[] = [
  { id: 'profile', labelKey: 'settings.profile.title', icon: User },
  { id: 'security', labelKey: 'settings.security.title', icon: ShieldCheck },
  { id: 'voice', labelKey: 'settings.voice.title', icon: Mic },
];

const VOICES: { name: VoiceName; label: string; desc: string; emoji: string }[] = [
  { name: 'Zephyr', label: 'Zephyr', desc: 'Gentle & airy — soft, feminine, and warm.', emoji: '✨' },
  { name: 'Aoede', label: 'Aoede', desc: 'Breathy & expressive — natural and conversational.', emoji: '🌊' },
  { name: 'Kore', label: 'Kore', desc: 'Clear & precise — calm and professional.', emoji: '🎙' },
];

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 pr-10 text-sm text-foreground placeholder:text-muted/50 outline-none transition-colors focus:border-signal/60 focus:ring-1 focus:ring-signal/20"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-foreground"
          tabIndex={-1}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}

function InlineMessage({ text, ok }: { text: string; ok: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-xl border px-3 py-2 text-sm',
        ok ? 'border-mint/30 bg-mint/10 text-mint' : 'border-danger/30 bg-danger/10 text-danger',
      )}
    >
      {ok && <CheckCircle2 className="size-4 shrink-0" />}
      {text}
    </div>
  );
}

export default function SettingsPage() {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const {
    theme, setTheme,
    voice, setVoice,
    voiceBgMode, setVoiceBgMode,
    keepaliveEnabled, setKeepaliveEnabled,
    autoBriefingEnabled, setAutoBriefingEnabled,
    autoBriefingVoice, setAutoBriefingVoice,
    voiceOnLogin, setVoiceOnLogin,
    saveAiIdentity,
  } = usePreferencesStore();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // AI intent: navigate to a specific settings tab with animation
  useUiIntent('switch_settings_tab', useCallback((intent) => {
    setActiveTab(intent.tab);
  }, []));
  useUiIntent('set_theme', useCallback((intent) => setTheme(intent.mode), [setTheme]));
  useUiIntent('set_voice', useCallback((intent) => setVoice(intent.name), [setVoice]));
  useUiIntent('set_voice_bg', useCallback((intent) => setVoiceBgMode(intent.mode), [setVoiceBgMode]));
  useUiIntent('set_voice_keepalive', useCallback((intent) => setKeepaliveEnabled(intent.enabled), [setKeepaliveEnabled]));
  useUiIntent('set_morning_briefing', useCallback((intent) => setAutoBriefingEnabled(intent.enabled), [setAutoBriefingEnabled]));
  useUiIntent('set_briefing_auto_voice', useCallback((intent) => setAutoBriefingVoice(intent.enabled), [setAutoBriefingVoice]));
  const setWakeWordEnabled = usePreferencesStore((s) => s.setWakeWordEnabled);
  const setWakeWord = usePreferencesStore((s) => s.setWakeWord);
  useUiIntent('set_wake_word_enabled', useCallback((intent) => setWakeWordEnabled(intent.enabled), [setWakeWordEnabled]));
  useUiIntent('set_wake_word', useCallback((intent) => setWakeWord(intent.word), [setWakeWord]));
  useUiIntent('save_ai_identity', useCallback((intent) => {
    saveAiIdentity(intent.aiName, intent.userNickname);
  }, [saveAiIdentity]));



  // Profile
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [profileMsg, setProfileMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const updateProfile = useUpdateProfile();

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      await updateProfile.mutateAsync({ fullName: fullName.trim() || undefined });
      setProfileMsg({ text: t('settings.profile.saveSuccess'), ok: true });
    } catch {
      setProfileMsg({ text: t('settings.profile.saveFail'), ok: false });
    }
  };

  // Password
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const changePassword = useChangePassword();

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw !== confirmPw) {
      setPwMsg({ text: t('settings.security.passwordMismatch'), ok: false });
      return;
    }
    try {
      await changePassword.mutateAsync({ currentPassword: currentPw, newPassword: newPw });
      setPwMsg({ text: t('settings.security.saveSuccess'), ok: true });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    } catch {
      setPwMsg({ text: t('settings.security.saveFail'), ok: false });
    }
  };

  const tabIndex = TABS.findIndex((tab) => tab.id === activeTab);

  return (
    <div className="mx-auto max-w-2xl px-6 py-10 lg:py-12">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mb-8"
      >
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('settings.subtitle')}</p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{t('settings.title')}</h1>
      </motion.header>

      {/* Tab bar */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
        className="mb-6 flex gap-1 rounded-2xl border border-border bg-surface p-1"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-200',
                active ? 'text-foreground' : 'text-muted hover:text-foreground/80',
              )}
            >
              {active && (
                <motion.span
                  layoutId="settings-tab-pill"
                  className="absolute inset-0 rounded-xl bg-elevated shadow-sm"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon className="size-4" />
                {t(tab.labelKey as Parameters<typeof t>[0])}
              </span>
            </button>
          );
        })}
      </motion.div>

      {/* Tab content with slide animation */}
      <div className="relative overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: tabIndex > TABS.findIndex((tab) => tab.id === activeTab) ? -24 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === 'profile' && (
              <div className="rounded-2xl border border-border bg-surface p-6">
                <div className="mb-5 flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-signal">
                    <User className="size-[18px]" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-foreground">{t('settings.profile.title')}</h2>
                    <p className="mt-0.5 text-sm text-muted">{t('settings.profile.description')}</p>
                  </div>
                </div>
                <form onSubmit={handleProfile} className="flex flex-col gap-4">
                  <div>
                    <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium text-foreground">
                      {t('settings.profile.fieldName')}
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('settings.profile.namePlaceholder')}
                      className="w-full rounded-xl border border-border bg-elevated px-3 py-2.5 text-sm text-foreground placeholder:text-muted/50 outline-none transition-colors focus:border-signal/60 focus:ring-1 focus:ring-signal/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-foreground">
                      {t('settings.profile.fieldEmail')}
                    </label>
                    <input
                      type="text"
                      value={user?.email ?? ''}
                      readOnly
                      className="w-full cursor-not-allowed rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-muted outline-none"
                    />
                    <p className="mt-1.5 text-xs text-muted/60">{t('settings.profile.emailNote')}</p>
                  </div>
                  {profileMsg && <InlineMessage text={profileMsg.text} ok={profileMsg.ok} />}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updateProfile.isPending}
                      className="rounded-xl bg-signal px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {updateProfile.isPending ? '…' : t('common.save')}
                    </button>
                  </div>
                </form>

                {/* Appearance */}
                <div className="mt-5 rounded-xl border border-border bg-elevated p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Palette className="size-4 text-signal" />
                    <span className="text-sm font-medium text-foreground">{t('settings.extra.appearance')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { id: 'dark', label: t('calendar.themeDark'), icon: Moon },
                      { id: 'light', label: t('calendar.themeLight'), icon: Sun },
                    ] as { id: AppTheme; label: string; icon: React.ElementType }[]).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTheme(id)}
                        className={cn(
                          'flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                          theme === id
                            ? 'border-signal bg-signal/10 text-signal'
                            : 'border-border text-muted hover:border-signal/40 hover:text-foreground',
                        )}
                      >
                        <Icon className="size-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="rounded-2xl border border-border bg-surface p-6">
                <div className="mb-5 flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-signal">
                    <ShieldCheck className="size-[18px]" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-foreground">{t('settings.security.title')}</h2>
                    <p className="mt-0.5 text-sm text-muted">{t('settings.security.description')}</p>
                  </div>
                </div>
                <form onSubmit={handlePassword} className="flex flex-col gap-4">
                  <PasswordField
                    id="currentPw"
                    label={t('settings.security.currentPassword')}
                    value={currentPw}
                    onChange={setCurrentPw}
                  />
                  <PasswordField
                    id="newPw"
                    label={t('settings.security.newPassword')}
                    value={newPw}
                    onChange={setNewPw}
                    placeholder={t('settings.extra.passwordHint')}
                  />
                  <PasswordField
                    id="confirmPw"
                    label={t('settings.security.confirmPassword')}
                    value={confirmPw}
                    onChange={setConfirmPw}
                  />
                  {pwMsg && <InlineMessage text={pwMsg.text} ok={pwMsg.ok} />}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={changePassword.isPending || !currentPw || !newPw || !confirmPw}
                      className="rounded-xl bg-signal px-5 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {changePassword.isPending ? '…' : t('common.save')}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === 'voice' && (
              <div className="rounded-2xl border border-border bg-surface p-6">
                <div className="mb-5 flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-signal">
                    <Mic className="size-[18px]" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-foreground">{t('settings.voice.title')}</h2>
                    <p className="mt-0.5 text-sm text-muted">{t('settings.voice.description')}</p>
                  </div>
                </div>
                {/* Voice background mode toggle */}
                <div className="mb-5 rounded-xl border border-border bg-elevated p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Layers className="size-4 text-signal" />
                    <span className="text-sm font-medium text-foreground">{t('settings.extra.voiceBg')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['aura', 'full'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setVoiceBgMode(mode)}
                        className={cn(
                          'rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                          voiceBgMode === mode
                            ? 'border-signal bg-signal/10 text-signal'
                            : 'border-border text-muted hover:border-signal/40 hover:text-foreground',
                        )}
                      >
                        {mode === 'aura' ? `✦ ${t('settings.extra.bgAura')}` : `〰 ${t('settings.extra.bgFull')}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {VOICES.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => setVoice(v.name)}
                      className={cn(
                        'relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all duration-150',
                        voice === v.name
                          ? 'border-signal bg-signal/10 shadow-[0_0_0_1px_hsl(var(--signal)/0.4)]'
                          : 'border-border bg-elevated hover:border-signal/40',
                      )}
                    >
                      {voice === v.name && (
                        <span className="absolute right-3 top-3 flex size-5 items-center justify-center rounded-full bg-signal">
                          <CheckCircle2 className="size-3 text-background" />
                        </span>
                      )}
                      <span className="text-xl leading-none">{v.emoji}</span>
                      <div>
                        <p className={cn('text-sm font-semibold', voice === v.name ? 'text-signal' : 'text-foreground')}>
                          {v.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">{t(`settings.extra.voiceDesc.${v.name}`)}</p>
                      </div>
                    </button>
                  ))}
                </div>

                {/* ── Voice Keepalive ── */}
                <div className="mt-5 rounded-xl border border-border bg-elevated p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Timer className="size-4 shrink-0 text-signal" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{t('settings.extra.keepalive')}</p>
                        <p className="text-xs text-muted">{t('settings.extra.keepaliveHint')}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={keepaliveEnabled}
                      onClick={() => setKeepaliveEnabled(!keepaliveEnabled)}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                        keepaliveEnabled ? 'bg-signal' : 'bg-border',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block size-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out',
                          keepaliveEnabled ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* ── Morning Briefing ── */}
                <div className="mt-3 rounded-xl border border-border bg-elevated p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-signal" />
                    <span className="text-sm font-medium text-foreground">{t('settings.extra.briefing')}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-foreground">{t('settings.extra.briefingShow')}</p>
                      <p className="text-xs text-muted">{t('settings.extra.briefingShowHint')}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoBriefingEnabled}
                      onClick={() => setAutoBriefingEnabled(!autoBriefingEnabled)}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                        autoBriefingEnabled ? 'bg-signal' : 'bg-border',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block size-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out',
                          autoBriefingEnabled ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-foreground">{t('settings.extra.briefingVoice')}</p>
                      <p className="text-xs text-muted">{t('settings.extra.briefingVoiceHint')}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoBriefingVoice}
                      onClick={() => setAutoBriefingVoice(!autoBriefingVoice)}
                      disabled={!autoBriefingEnabled}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-40',
                        autoBriefingVoice && autoBriefingEnabled ? 'bg-signal' : 'bg-border',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block size-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out',
                          autoBriefingVoice && autoBriefingEnabled ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* ── Hands-free activation ── */}
                <HandsFreeCard />

                {/* ── Connect voice on login ── */}
                <div className="mt-3 rounded-xl border border-border bg-elevated p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <LogIn className="size-4 text-signal" />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {t('settings.loginVoice.title')}
                        </p>
                        <p className="text-xs text-muted">
                          {t('settings.loginVoice.description')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={voiceOnLogin}
                      onClick={() => setVoiceOnLogin(!voiceOnLogin)}
                      className={cn(
                        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none',
                        voiceOnLogin ? 'bg-signal' : 'bg-border',
                      )}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block size-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out',
                          voiceOnLogin ? 'translate-x-5' : 'translate-x-0',
                        )}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
