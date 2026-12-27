'use client';

import type { GuestStatus } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Calendar, CheckCheck, ClipboardList, Loader2, MapPin, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NotificationItem } from '@/components/notifications/notification-item';
import { useMarkAllRead, useMarkRead, useNotifications } from '@/hooks/use-notifications';
import { useEventSentInvitations, useInvitations, useRespondInvitation } from '@/hooks/use-invitations';
import { useTaskInvitations, useRespondTaskInvitation, useTaskSentInvitations } from '@/hooks/use-task-guests';
import { activeLocaleTag, useT } from '@/lib/i18n';
import { Button } from '@aph/ui';
import { usePageContextStore } from '@/stores/page-context.store';
import { useUiIntent } from '@/hooks/use-ui-intent';

type Tab = 'notifications' | 'invitations' | 'sent';
type InvitationFilter = 'all' | GuestStatus;

const STATUS_STYLES: Record<GuestStatus, string> = {
  pending: 'bg-signal/10 text-signal',
  accepted: 'bg-success/10 text-success',
  declined: 'bg-muted/10 text-muted',
  maybe: 'bg-mint/10 text-mint',
};

function formatEventTime(startTime: string, endTime: string, isAllDay: boolean): string {
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (isAllDay) {
    return start.toLocaleDateString(activeLocaleTag(), { weekday: 'short', month: 'short', day: 'numeric' });
  }
  const date = start.toLocaleDateString(activeLocaleTag(), { weekday: 'short', month: 'short', day: 'numeric' });
  const startStr = start.toLocaleTimeString(activeLocaleTag(), { hour: '2-digit', minute: '2-digit' });
  const endStr = end.toLocaleTimeString(activeLocaleTag(), { hour: '2-digit', minute: '2-digit' });
  return `${date} · ${startStr}–${endStr}`;
}

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('notifications');
  const [filter, setFilter] = useState<InvitationFilter>('all');
  const [sentFilter, setSentFilter] = useState<InvitationFilter>('all');

  const { data: notifications, isLoading: notifLoading, isError: notifError } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const { data: invitations, isLoading: invLoading, isError: invError } = useInvitations();
  const respond = useRespondInvitation();
  const { data: taskInvitations, isLoading: taskInvLoading, isError: taskInvError } = useTaskInvitations();
  const respondTask = useRespondTaskInvitation();
  const { data: sentTaskInvitations, isLoading: sentTaskLoading, isError: sentTaskError } = useTaskSentInvitations();
  const { data: sentEventInvitations, isLoading: sentEventLoading, isError: sentEventError } = useEventSentInvitations();
  const sentLoading = sentTaskLoading || sentEventLoading;
  const sentError = sentTaskError || sentEventError;
  const sentInvitations = [
    ...(sentTaskInvitations ?? []).map((inv) => ({ kind: 'task' as const, inv })),
    ...(sentEventInvitations ?? []).map((inv) => ({ kind: 'event' as const, inv })),
  ].sort((a, b) => new Date(b.inv.createdAt).getTime() - new Date(a.inv.createdAt).getTime());
  const sentPending = sentInvitations.filter((s) => s.inv.status === 'pending').length;
  const sentCounts: Record<InvitationFilter, number> = {
    all: sentInvitations.length,
    pending: sentPending,
    accepted: sentInvitations.filter((s) => s.inv.status === 'accepted').length,
    declined: sentInvitations.filter((s) => s.inv.status === 'declined').length,
    maybe: sentInvitations.filter((s) => s.inv.status === 'maybe').length,
  };
  const filteredSent = sentInvitations.filter(
    (s) => sentFilter === 'all' || s.inv.status === sentFilter,
  );

  const t = useT();

  const sorted = [...(notifications ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const unreadCount = sorted.filter((n) => !n.readAt).length;
  const pendingInvites =
    (invitations ?? []).filter((i) => i.status === 'pending').length +
    (taskInvitations ?? []).filter((i) => i.status === 'pending').length;

  useUiIntent('switch_notifications_tab', (intent) => setActiveTab(intent.tab));
  useUiIntent('filter_invitations', (intent) => {
    setActiveTab('invitations');
    setFilter(intent.status);
  });

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    setPageContext(
      `Page: Notifications. Unread notifications: ${unreadCount}. Total: ${sorted.length}. ` +
      `Pending invitations: ${pendingInvites}. Active tab: ${activeTab}.`,
    );
  }, [unreadCount, sorted.length, pendingInvites, activeTab, setPageContext]);

  const filteredInvitations = (invitations ?? []).filter(
    (inv) => filter === 'all' || inv.status === filter,
  );

  // The three tabs answer three different questions, so each carries its own one-line explanation
  // under the switcher — "Invitations" vs "Sent" is otherwise easy to read the wrong way round.
  const tabs: { id: Tab; label: string; badge?: number; hint: string }[] = [
    {
      id: 'notifications',
      label: t('notifications.tab'),
      badge: unreadCount || undefined,
      hint: t('notifications.tabHint'),
    },
    {
      id: 'invitations',
      label: t('notifications.invitations.tab'),
      badge: pendingInvites || undefined,
      hint: t('notifications.invitations.tabHint'),
    },
    {
      id: 'sent',
      label: t('notifications.sent.tab'),
      badge: sentPending || undefined,
      hint: t('notifications.sent.tabHint'),
    },
  ];
  const activeHint = tabs.find((tab) => tab.id === activeTab)?.hint ?? '';

  const filterButtons: { id: InvitationFilter; label: string }[] = [
    { id: 'all', label: t('notifications.invitations.filterAll') },
    { id: 'pending', label: t('notifications.invitations.filterPending') },
    { id: 'accepted', label: t('notifications.invitations.filterAccepted') },
    { id: 'declined', label: t('notifications.invitations.filterDeclined') },
    { id: 'maybe', label: t('notifications.invitations.filterMaybe') },
  ];

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:py-12">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('notifications.subtitle')}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{t('notifications.title')}</h1>
        </div>
        {activeTab === 'notifications' && unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
            className="flex items-center gap-2 rounded-xl border border-border bg-elevated px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground disabled:opacity-50"
          >
            <CheckCheck className="size-4" />
            {t('notifications.markAllRead')}
          </button>
        )}
      </motion.header>

      {/* Tab switcher */}
      <div className="relative mt-8 flex gap-1 rounded-xl border border-border bg-elevated p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${activeTab === tab.id ? 'text-foreground' : 'text-muted'}`}
          >
            {activeTab === tab.id && (
              <motion.span
                layoutId="notif-tab-bg"
                className="absolute inset-0 rounded-lg bg-surface shadow-sm"
                transition={{ type: 'spring', stiffness: 400, damping: 35 }}
              />
            )}
            <span className="relative">{tab.label}</span>
            {tab.badge != null && tab.badge > 0 && (
              <span className="relative flex size-5 items-center justify-center rounded-full bg-signal text-[10px] font-bold text-background">
                {tab.badge > 99 ? '99+' : tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <p className="mt-2 px-1 text-xs text-muted">{activeHint}</p>

      <AnimatePresence mode="wait">
        {activeTab === 'notifications' ? (
          <motion.div
            key="notifications"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            {notifLoading && <div className="flex justify-center py-20 text-muted"><Loader2 className="size-6 animate-spin" /></div>}
            {notifError && <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{t('notifications.loadError')}</p>}
            {!notifLoading && !notifError && sorted.length === 0 && (
              <div className="flex flex-col items-center gap-4 py-20 text-center">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-elevated">
                  <Bell className="size-8 text-muted/50" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{t('notifications.empty')}</p>
                  <p className="mt-1 text-sm text-muted">{t('notifications.emptyDesc')}</p>
                </div>
              </div>
            )}
            {!notifLoading && !notifError && sorted.length > 0 && (
              <div className="divide-y divide-border rounded-2xl border border-border bg-elevated overflow-hidden">
                {sorted.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onRead={(id) => markRead.mutate(id)}
                    showReadButton
                  />
                ))}
              </div>
            )}
          </motion.div>
        ) : activeTab === 'invitations' ? (
          <motion.div
            key="invitations"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-6 space-y-8"
          >
            {/* Event invitations section */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Calendar className="size-4 text-muted" />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
                  {t('notifications.invitations.eventSection')}
                </h2>
              </div>

              {/* Filter row */}
              <div className="mb-4 flex flex-wrap gap-2">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setFilter(btn.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      filter === btn.id
                        ? 'border-signal/40 bg-signal/10 text-signal'
                        : 'border-border bg-elevated text-muted hover:text-foreground'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {invLoading && <div className="flex justify-center py-10 text-muted"><Loader2 className="size-6 animate-spin" /></div>}
              {invError && <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{t('notifications.invitations.loadError')}</p>}

              {!invLoading && !invError && filteredInvitations.length === 0 && (
                <p className="rounded-xl border border-border bg-elevated px-4 py-6 text-center text-sm text-muted">
                  {t('notifications.invitations.empty')}
                </p>
              )}

              {!invLoading && !invError && filteredInvitations.length > 0 && (
                <div className="space-y-3">
                  {filteredInvitations.map((inv, i) => (
                    <motion.div
                      key={inv.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: i * 0.04 }}
                      className="rounded-2xl border border-border bg-elevated p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-display text-base font-semibold text-foreground">{inv.event.title}</p>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[inv.status]}`}>
                              {t(`notifications.invitations.filter${inv.status.charAt(0).toUpperCase()}${inv.status.slice(1)}` as 'notifications.invitations.filterPending')}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {t('notifications.invitations.organizer')}: {inv.organizer.fullName ?? inv.organizer.email}
                          </p>
                          <p className="mt-1.5 text-xs text-muted/80">
                            {formatEventTime(inv.event.startTime, inv.event.endTime, inv.event.isAllDay)}
                          </p>
                          {inv.event.location && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-muted/70">
                              <MapPin className="size-3" />
                              {inv.event.location}
                            </p>
                          )}
                        </div>
                      </div>
                      {inv.status === 'pending' && (
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" onClick={() => respond.mutate({ id: inv.id, status: 'accepted' })} loading={respond.isPending} className="flex-1">
                            {t('notifications.invitations.accept')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => respond.mutate({ id: inv.id, status: 'maybe' })} loading={respond.isPending}>
                            {t('notifications.invitations.maybe')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => respond.mutate({ id: inv.id, status: 'declined' })} loading={respond.isPending} className="text-danger hover:bg-danger/10">
                            {t('notifications.invitations.decline')}
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Task invitations section */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <ClipboardList className="size-4 text-muted" />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">
                  {t('notifications.invitations.taskSection')}
                </h2>
              </div>

              {taskInvLoading && <div className="flex justify-center py-10 text-muted"><Loader2 className="size-6 animate-spin" /></div>}
              {taskInvError && <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{t('notifications.taskInvitations.loadError')}</p>}

              {!taskInvLoading && !taskInvError && (taskInvitations ?? []).length === 0 && (
                <p className="rounded-xl border border-border bg-elevated px-4 py-6 text-center text-sm text-muted">
                  {t('notifications.taskInvitations.empty')}
                </p>
              )}

              {!taskInvLoading && !taskInvError && (taskInvitations ?? []).length > 0 && (
                <div className="space-y-3">
                  {(taskInvitations ?? []).map((inv, i) => (
                    <motion.div
                      key={inv.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: i * 0.04 }}
                      className="rounded-2xl border border-border bg-elevated p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-display text-base font-semibold text-foreground">{inv.task.title}</p>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[inv.status]}`}>
                              {t(`notifications.invitations.filter${inv.status.charAt(0).toUpperCase()}${inv.status.slice(1)}` as 'notifications.invitations.filterPending')}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {t('notifications.taskInvitations.assignedBy')}: {inv.organizer.fullName ?? inv.organizer.email}
                          </p>
                          {inv.task.dueDate && (
                            <p className="mt-1 text-xs text-muted/70">
                              {new Date(inv.task.dueDate).toLocaleDateString(activeLocaleTag(), { weekday: 'short', month: 'short', day: 'numeric' })}
                            </p>
                          )}
                        </div>
                      </div>
                      {inv.status === 'pending' && (
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" onClick={() => respondTask.mutate({ id: inv.id, status: 'accepted' })} loading={respondTask.isPending} className="flex-1">
                            {t('notifications.invitations.accept')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => respondTask.mutate({ id: inv.id, status: 'declined' })} loading={respondTask.isPending} className="text-danger hover:bg-danger/10">
                            {t('notifications.invitations.decline')}
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="sent"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            {sentLoading && <div className="flex justify-center py-20 text-muted"><Loader2 className="size-6 animate-spin" /></div>}
            {sentError && <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{t('notifications.sent.loadError')}</p>}

            {!sentLoading && !sentError && sentInvitations.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t('notifications.sent.filterLabel')}>
                {filterButtons.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={sentFilter === f.id}
                    onClick={() => setSentFilter(f.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/60 ${
                      sentFilter === f.id
                        ? 'border-signal/40 bg-signal/10 text-signal'
                        : 'border-border bg-elevated text-muted hover:text-foreground'
                    }`}
                  >
                    {f.label}
                    <span className="ml-1.5 font-mono opacity-70">{sentCounts[f.id]}</span>
                  </button>
                ))}
              </div>
            )}

            {!sentLoading && !sentError && sentInvitations.length === 0 && (
              <div className="flex flex-col items-center gap-4 py-20 text-center">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-elevated">
                  <Send className="size-8 text-muted/50" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{t('notifications.sent.empty')}</p>
                  <p className="mt-1 text-sm text-muted">{t('notifications.sent.emptyDesc')}</p>
                </div>
              </div>
            )}

            {!sentLoading && !sentError && sentInvitations.length > 0 && filteredSent.length === 0 && (
              <p className="rounded-xl border border-border bg-elevated p-6 text-center text-sm text-muted">
                {t('notifications.sent.emptyFilter')}
              </p>
            )}

            {!sentLoading && !sentError && filteredSent.length > 0 && (
              <div className="space-y-3">
                {filteredSent.map(({ kind, inv }, i) => (
                  <motion.div
                    key={`${kind}-${inv.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.04 }}
                    className="rounded-2xl border border-border bg-elevated p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {kind === 'event' && <Calendar className="size-3.5 shrink-0 text-muted" />}
                          <p className="truncate font-display text-base font-semibold text-foreground">
                            {kind === 'task' ? inv.task.title : inv.event.title}
                          </p>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[inv.status]}`}>
                            {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {t('notifications.sent.youInvited')} {inv.invitee.fullName ?? inv.invitee.email}
                          {inv.status === 'pending' && (
                            <span className="ml-1.5 text-muted/70">· {t('notifications.sent.awaitingReply')}</span>
                          )}
                        </p>
                        <p className="mt-1 text-xs text-muted/70">
                          {kind === 'event'
                            ? formatEventTime(inv.event.startTime, inv.event.endTime, inv.event.isAllDay)
                            : new Date(inv.createdAt).toLocaleDateString(activeLocaleTag(), {
                                weekday: 'short', month: 'short', day: 'numeric',
                              })}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
