import { activeLocaleTag } from '@/lib/i18n';
import { useLocaleStore } from '@/stores/locale.store';
/** Short time label for a chat message, e.g. "14:05". */
export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(activeLocaleTag(), { hour: '2-digit', minute: '2-digit' });
}

/** Sidebar label for a session — its derived title, or a fallback for an untitled one. */
export function sessionLabel(title: string | null): string {
  if (title?.trim()) return title.trim();
  return useLocaleStore.getState().locale === 'sr' ? 'Novi razgovor' : 'New chat';
}
