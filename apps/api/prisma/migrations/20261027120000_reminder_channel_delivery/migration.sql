-- AlterTable: per-channel delivery state, so a retry never repeats a channel that already delivered
ALTER TABLE "reminders" ADD COLUMN     "email_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "email_sent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "in_app_sent" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: reminders already sent stay sent, with every enabled channel marked as delivered
UPDATE "reminders"
SET "in_app_sent" = "channel_in_app",
    "email_sent"  = "channel_email"
WHERE "is_sent" = true;
