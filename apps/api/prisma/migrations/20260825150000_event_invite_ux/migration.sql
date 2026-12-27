-- AddValue cannot run inside a transaction; Prisma marks this migration as non-transactional.
-- prisma-client-js: {"skipTransactions": true}

ALTER TYPE "GuestStatus" ADD VALUE IF NOT EXISTS 'maybe';
ALTER TYPE "NotificationKind" ADD VALUE IF NOT EXISTS 'event_invite';
ALTER TYPE "NotificationKind" ADD VALUE IF NOT EXISTS 'rsvp_response';
