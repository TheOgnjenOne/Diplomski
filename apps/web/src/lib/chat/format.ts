/** Short time label for a chat message, e.g. "14:05". */
export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

/** Sidebar label for a session — its derived title, or a fallback for an untitled one. */
export function sessionLabel(title: string | null): string {
  return title?.trim() || 'New chat';
}
