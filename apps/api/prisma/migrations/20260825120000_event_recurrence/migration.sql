-- AlterTable: add recurrence columns to calendar_events
ALTER TABLE "calendar_events" ADD COLUMN "recurrence_rule" TEXT;
ALTER TABLE "calendar_events" ADD COLUMN "recurrence_until" TIMESTAMP(3);
