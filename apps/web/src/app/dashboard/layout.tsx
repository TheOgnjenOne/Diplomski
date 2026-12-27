'use client';

import type { AgentUiAction } from '@aph/types';
import { Button, Logo, cn } from '@aph/ui';
import { LogOut, Search, Settings } from 'lucide-react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import { AssistantDock } from '@/components/assistant/assistant-dock';
import { FocusTimer } from '@/components/assistant/focus-timer';
import { LanguageSwitcher } from '@/components/locale/language-switcher';
import { MorningBriefing } from '@/components/assistant/morning-briefing';
import { VoiceController } from '@/components/assistant/voice-controller';
import { DashboardNav } from '@/components/dashboard/dashboard-nav';
import { FullScreenLoader } from '@/components/full-screen-loader';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { NotificationToaster } from '@/components/notifications/notification-toaster';
import { ReminderAlarm } from '@/components/notifications/reminder-alarm';
import { SearchModal } from '@/components/search/search-modal';
import { useRequireAuth } from '@/hooks/use-require-auth';
import { useAuthStore } from '@/stores/auth.store';
import { useT } from '@/lib/i18n';
import { useUiIntentStore } from '@/stores/ui-intent.store';
import { useFormDialogStore } from '@/stores/form-dialog.store';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { useLocaleStore } from '@/stores/locale.store';

/** Which dashboard sub-path an intent targets (layout handles navigation; pages handle dialogs). */
function intentTargetPath(intent: AgentUiAction): string | null {
  switch (intent.type) {
    case 'navigate': return intent.view === 'overview' ? '/dashboard' : `/dashboard/${intent.view}`;
    case 'open_task': case 'edit_task': case 'new_task': case 'filter_category': case 'open_categories': return '/dashboard/tasks';
    case 'open_reminder': case 'new_reminder': return '/dashboard/reminders';
    case 'open_event': case 'edit_event': case 'new_event': case 'set_calendar_view': case 'show_availability': case 'compare_calendar': return '/dashboard/calendar';
    case 'open_task_updates': return '/dashboard/tasks';
    case 'switch_settings_tab': return '/dashboard/settings';
    case 'search_contacts': return '/dashboard/contacts';
    case 'switch_notifications_tab': case 'filter_invitations': return '/dashboard/notifications';
    default: return null;
  }
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const clear = useAuthStore((state) => state.clear);
  const { ready, user } = useRequireAuth();
  const t = useT();
  const setLocale = useLocaleStore((s) => s.setLocale);
  useUiIntent('switch_locale', (intent) => setLocale(intent.locale));
  useUiIntent('logout', () => { clear(); router.replace('/login'); });

  const [searchOpen, setSearchOpen] = useState(false);
  const toggleSearch = useCallback(() => setSearchOpen((v) => !v), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleSearch]);

  // Peek at the intent queue to drive navigation, but never consume — the destination page
  // consumes each intent once it mounts. Routes to the newest unseen intent that targets a page.
  const queue = useUiIntentStore((s) => s.queue);
  const formDialogOpen = useFormDialogStore((s) => s.openCount > 0);
  const layoutSeqRef = useRef(0);
  useEffect(() => {
    const unseen = queue.filter((q) => q.seq > layoutSeqRef.current);
    if (unseen.length === 0) return;
    layoutSeqRef.current = unseen[unseen.length - 1].seq;
    for (let i = unseen.length - 1; i >= 0; i--) {
      const action = unseen[i].action;
      const target = intentTargetPath(action);
      if (!target) continue;
      // A create/edit form is open: routing away unmounts it and throws away everything filled in
      // so far. Only an explicit ui_navigate (the user really asked to go elsewhere) may do that.
      if (formDialogOpen && action.type !== 'navigate') break;
      if (pathname !== target) router.push(target);
      break;
    }
  }, [queue, pathname, router, formDialogOpen]);

  if (!ready || !user) {
    return <FullScreenLoader />;
  }

  const logout = (): void => {
    clear();
    router.replace('/login');
  };

  return (
    <div className="relative min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <div className="pointer-events-none fixed inset-0 bg-grid" />

      <aside className="panel-scroll relative z-10 flex items-center justify-between gap-4 border-b border-border px-5 py-4 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:justify-start lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
        <Logo />
        <div className="hidden lg:mt-4 lg:block lg:w-full">
          <button
            type="button"
            onClick={toggleSearch}
            title={`${t('search.open')} (Ctrl+Shift+F)`}
            className="flex w-full items-center gap-2 rounded-xl border border-border bg-elevated px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <Search className="size-3.5 shrink-0" />
            <span className="flex-1 text-left">{t('search.placeholder')}</span>
            <kbd className="hidden rounded border border-border px-1 font-mono text-[10px] lg:inline">⌃⇧F</kbd>
          </button>
        </div>
        <div className="hidden lg:mt-4 lg:block lg:flex-1">
          <DashboardNav />
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleSearch}
            title={t('search.open')}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <Search className="size-4" />
          </button>
          <DashboardNav />
        </div>
        <div className="flex items-center gap-3 lg:flex-col lg:items-stretch lg:border-t lg:border-border lg:pt-4">
          <Link
            href="/dashboard/settings"
            className={cn(
              'group hidden min-w-0 rounded-xl px-3 py-2 transition-colors hover:bg-elevated lg:block',
              pathname.startsWith('/dashboard/settings') && 'bg-elevated',
            )}
            title={t('nav.settings')}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-medium text-foreground">{user.fullName ?? 'User'}</p>
              <Settings className="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <p className="truncate font-mono text-xs text-muted">{user.email}</p>
          </Link>
          <div className="flex items-center gap-1 lg:justify-between lg:px-1">
            <NotificationBell />
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut className="size-4" />
              <span className="hidden lg:inline">{t('nav.signOut')}</span>
            </Button>
          </div>
          <div className="hidden lg:flex lg:justify-center lg:pt-2">
            <LanguageSwitcher />
          </div>
        </div>
      </aside>

      <ErrorBoundary label="main">
        <main className="relative z-10 min-w-0">{children}</main>
      </ErrorBoundary>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ErrorBoundary label="AssistantDock"><AssistantDock /></ErrorBoundary>
      <ErrorBoundary label="VoiceController"><VoiceController /></ErrorBoundary>
      <ErrorBoundary label="NotificationToaster"><NotificationToaster /></ErrorBoundary>
      <ErrorBoundary label="MorningBriefing"><MorningBriefing /></ErrorBoundary>
      <ErrorBoundary label="FocusTimer"><FocusTimer /></ErrorBoundary>
      <ErrorBoundary label="ReminderAlarm"><ReminderAlarm /></ErrorBoundary>
    </div>
  );
}
