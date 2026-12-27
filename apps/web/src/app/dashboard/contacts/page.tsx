'use client';

import { useEffect, useState } from 'react';
import { Button, Input } from '@aph/ui';
import { motion } from 'framer-motion';
import { Search, UserPlus, Loader2 } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { useContacts, useContactSearch, useSendContactRequest } from '@/hooks/use-contacts';
import { ContactCard } from '@/components/contacts/contact-card';
import { apiErrorMessage } from '@/lib/api';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { usePageContextStore } from '@/stores/page-context.store';

export default function ContactsPage() {
  const t = useT();
  const [query, setQuery] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  useUiIntent('search_contacts', (intent) => setQuery(intent.query));

  const { data: contacts, isLoading } = useContacts();
  const pending = contacts?.filter((c) => c.status === 'pending') ?? [];
  const accepted = contacts?.filter((c) => c.status === 'accepted') ?? [];

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    setPageContext(
      `Page: Contacts. Connected: ${accepted.length}. Pending requests: ${pending.length}.` +
      (accepted.length > 0
        ? ` Connected with: ${accepted.map((c) => c.user.fullName ?? c.user.email).join(', ')}.`
        : ''),
    );
  }, [accepted.length, pending.length, accepted, setPageContext]);
  const { data: searchResults } = useContactSearch(query);
  const sendRequest = useSendContactRequest();

  const handleAdd = async () => {
    const email = addEmail.trim();
    if (!email) return;
    setAddError(null);
    try {
      await sendRequest.mutateAsync(email);
      setAddEmail('');
    } catch (err) {
      setAddError(apiErrorMessage(err, 'Failed to send request.'));
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-6 py-10 lg:py-12">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('contacts.subtitle')}</p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{t('contacts.title')}</h1>
      </motion.header>

      {/* Add contact */}
      <div className="space-y-2 rounded-2xl border border-border bg-elevated/40 p-4">
        <p className="font-mono text-xs uppercase tracking-[0.15em] text-muted">{t('contacts.addFriend')}</p>
        <div className="flex gap-2">
          <Input
            type="email"
            placeholder="email@example.com"
            value={addEmail}
            onChange={(e) => setAddEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleAdd(); }}
          />
          <Button
            onClick={() => void handleAdd()}
            loading={sendRequest.isPending}
            variant="secondary"
          >
            <UserPlus className="size-4" />
            {t('contacts.addFriend')}
          </Button>
        </div>
        {addError && <p className="text-sm text-danger">{addError}</p>}
      </div>

      {/* Search */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder={t('contacts.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        {query.trim().length >= 2 && searchResults && searchResults.length > 0 && (
          <ul className="space-y-1.5">
            {searchResults.map(({ user, contact }) => (
              <li
                key={user.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-elevated/40 px-4 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{user.fullName ?? user.email}</p>
                  {user.fullName && <p className="truncate font-mono text-xs text-muted">{user.email}</p>}
                </div>
                {!contact ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={sendRequest.isPending}
                    onClick={() => void sendRequest.mutateAsync(user.email)}
                  >
                    {t('contacts.addFriend')}
                  </Button>
                ) : (
                  <span className="text-xs text-muted">
                    {contact.status === 'pending' ? t('contacts.pending') : t('contacts.accepted')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {query.trim().length >= 2 && searchResults?.length === 0 && (
          <p className="text-sm text-muted">{t('contacts.noResults')}</p>
        )}
      </div>

      {/* Pending requests */}
      {pending.length > 0 && (
        <section className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.15em] text-muted">{t('contacts.pending')}</p>
          <ul className="space-y-2">
            {pending.map((c) => <li key={c.id}><ContactCard contact={c} /></li>)}
          </ul>
        </section>
      )}

      {/* Accepted contacts */}
      <section className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.15em] text-muted">{t('contacts.accepted')}</p>
        {isLoading ? (
          <div className="flex justify-center py-8 text-muted"><Loader2 className="size-5 animate-spin" /></div>
        ) : accepted.length > 0 ? (
          <ul className="space-y-2">
            {accepted.map((c) => <li key={c.id}><ContactCard contact={c} /></li>)}
          </ul>
        ) : (
          <p className="py-4 text-sm text-muted">{t('contacts.noContacts')}</p>
        )}
      </section>
    </div>
  );
}
