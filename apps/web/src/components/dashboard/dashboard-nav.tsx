'use client';

import { cn } from '@aph/ui';
import { Bell, BellRing, CalendarDays, LayoutDashboard, ListChecks, MessageSquare, Settings, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUnreadCount } from '@/hooks/use-notifications';
import { useT } from '@/lib/i18n';

interface NavItem {
  href: string;
  labelKey: 'nav.overview' | 'nav.tasks' | 'nav.calendar' | 'nav.reminders' | 'nav.chat' | 'nav.contacts' | 'nav.settings' | 'nav.notifications';
  icon: LucideIcon;
  soon?: boolean;
  badge?: boolean;
}

const ITEMS: NavItem[] = [
  { href: '/dashboard', labelKey: 'nav.overview', icon: LayoutDashboard },
  { href: '/dashboard/tasks', labelKey: 'nav.tasks', icon: ListChecks },
  { href: '/dashboard/calendar', labelKey: 'nav.calendar', icon: CalendarDays },
  { href: '/dashboard/reminders', labelKey: 'nav.reminders', icon: BellRing },
  { href: '/dashboard/notifications', labelKey: 'nav.notifications', icon: Bell, badge: true },
  { href: '/dashboard/contacts', labelKey: 'nav.contacts', icon: Users },
  { href: '/dashboard/chat', labelKey: 'nav.chat', icon: MessageSquare },
  { href: '/dashboard/settings', labelKey: 'nav.settings', icon: Settings },
];

export function DashboardNav() {
  const pathname = usePathname();
  const t = useT();
  const { data: countData } = useUnreadCount();
  const unread = countData?.unread ?? 0;

  return (
    <nav className="flex gap-0.5 lg:flex-col">
      {ITEMS.map((item) => {
        const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
        const Icon = item.icon;
        const label = t(item.labelKey);

        if (item.soon) {
          return (
            <span
              key={item.href}
              className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted/40"
            >
              <Icon className="size-4" />
              <span className="hidden lg:inline">{label}</span>
              <span className="ml-auto hidden font-mono text-[0.6rem] uppercase tracking-widest text-muted/30 lg:inline">
                soon
              </span>
            </span>
          );
        }

        const showBadge = item.badge && unread > 0;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
              active
                ? 'bg-elevated text-foreground'
                : 'text-muted hover:bg-elevated/50 hover:text-foreground',
            )}
          >
            {active && (
              <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-signal" />
            )}
            <span className="relative shrink-0">
              <Icon
                className={cn(
                  'size-[18px] transition-colors',
                  active ? 'text-signal' : 'text-muted group-hover:text-foreground',
                )}
              />
              {showBadge && (
                <span className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full bg-signal text-[9px] font-bold text-background">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </span>
            <span className="hidden lg:inline">{label}</span>
            {showBadge && (
              <span className="ml-auto hidden rounded-full bg-signal/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-signal lg:inline">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
