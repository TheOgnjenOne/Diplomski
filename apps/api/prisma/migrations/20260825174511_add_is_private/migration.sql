-- AlterTable
ALTER TABLE "calendar_events" ADD COLUMN     "is_private" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "is_private" BOOLEAN NOT NULL DEFAULT false;
