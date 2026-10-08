/**
 * Additive demo data — run with `pnpm --filter @aph/api run db:top-up`.
 *
 * Unlike `seed.ts`, this NEVER deletes anything: it tops up an existing database with the extra
 * material a live demo needs, and is safe to run repeatedly (every insert is keyed on something
 * stable and skipped when it is already there).
 *
 * What it adds, for nikola.jovanovic@aph.local:
 *   - more of Marko's own calendar events (this week → next month) so free/busy over a week or a
 *     month has real content;
 *   - extra tasks for Marko;
 *   - calendar sharing switched ON in both directions with Marko and Ana (without it, availability
 *     is refused no matter what the AI asks);
 *   - pending event + task invitations FROM Marko TO demo, plus matching notifications;
 *   - a reminder today at 18:15.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** A local Date `dayOffset` days from today at `hour:minute` (local wall time). */
function at(dayOffset: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main(): Promise<void> {
  const demo = await prisma.user.findUnique({ where: { email: 'nikola.jovanovic@aph.local' } });
  const marko = await prisma.user.findUnique({ where: { email: 'marko@aph.local' } });
  const ana = await prisma.user.findUnique({ where: { email: 'ana@aph.local' } });
  if (!demo || !marko) {
    throw new Error('nikola.jovanovic@aph.local and marko@aph.local must exist — run `pnpm db:seed` first.');
  }

  const markoDev = await prisma.category.findFirst({
    where: { userId: marko.id, name: 'Razvoj' },
  });
  const markoWork = await prisma.category.findFirst({
    where: { userId: marko.id, name: 'Posao' },
  });

  // ─── MARKO'S EVENTS ──────────────────────────────────────────────────────────
  // Timed, non-all-day events are the only ones free/busy counts. Days 3, 5, 6 and 10 are left
  // deliberately empty so "he is free on…" has something true to say.
  const events: { title: string; start: Date; end: Date; location: string }[] = [
    { title: 'Poziv sa klijentom', start: at(0, 9), end: at(0, 10), location: 'Zoom' },
    { title: 'Zajednički pregled koda', start: at(0, 13, 30), end: at(0, 14, 30), location: 'Google Meet' },
    { title: 'Radionica o arhitekturi', start: at(1, 11), end: at(1, 13), location: 'Kancelarija, soba 2' },
    { title: 'Razgovor sa kandidatom', start: at(2, 10), end: at(2, 11), location: 'Google Meet' },
    { title: 'Retrospektiva izdanja', start: at(4, 15), end: at(4, 16), location: 'Slack poziv' },
    { title: 'Radionica sa klijentom, prvi dan', start: at(7, 9), end: at(7, 17), location: 'Kod klijenta' },
    { title: 'Radionica sa klijentom, drugi dan', start: at(8, 9), end: at(8, 15), location: 'Kod klijenta' },
    { title: 'Proba izlaganja', start: at(12, 14), end: at(12, 15, 30), location: 'Kancelarija' },
    { title: 'Sastanak o infrastrukturi', start: at(16, 10), end: at(16, 11), location: 'Google Meet' },
    { title: 'Prikaz rezultata upravi', start: at(21, 13), end: at(21, 14, 30), location: 'Centrala, sala za sastanke' },
  ];

  const created: Record<string, string> = {};
  for (const e of events) {
    const existing = await prisma.calendarEvent.findFirst({
      where: { userId: marko.id, title: e.title, startTime: e.start },
    });
    const row =
      existing ??
      (await prisma.calendarEvent.create({
        data: {
          userId: marko.id,
          title: e.title,
          startTime: e.start,
          endTime: e.end,
          location: e.location,
        },
      }));
    created[e.title] = row.id;
  }

  // ─── MARKO'S TASKS ───────────────────────────────────────────────────────────
  const tasks: { title: string; description?: string; status: 'pending' | 'in_progress'; priority: 'low' | 'medium' | 'high'; due: Date; categoryId: string | null }[] = [
    { title: 'Preseliti bazu na Postgres 16', description: 'Izvoz, nadogradnja, provera indeksa.', status: 'in_progress', priority: 'high', due: at(0, 16), categoryId: markoDev?.id ?? null },
    { title: 'Predlog kvartalnog budžeta', status: 'pending', priority: 'high', due: at(6, 12), categoryId: markoWork?.id ?? null },
    { title: 'Popraviti nestabilne integracione testove', description: 'Grupa testova za kalendar pada u jednom od pet pokretanja.', status: 'pending', priority: 'medium', due: at(9, 15), categoryId: markoDev?.id ?? null },
    { title: 'Nadograditi izvršioce na CI serveru', status: 'pending', priority: 'low', due: at(17, 11), categoryId: markoDev?.id ?? null },
    { title: 'Pripremiti uputstvo za praktikanta', status: 'pending', priority: 'medium', due: at(24, 10), categoryId: markoWork?.id ?? null },
  ];

  const taskIds: Record<string, string> = {};
  for (const t of tasks) {
    const existing = await prisma.task.findFirst({ where: { userId: marko.id, title: t.title } });
    const row =
      existing ??
      (await prisma.task.create({
        data: {
          userId: marko.id,
          categoryId: t.categoryId,
          title: t.title,
          description: t.description,
          status: t.status,
          priority: t.priority,
          dueDate: t.due,
        },
      }));
    taskIds[t.title] = row.id;
  }

  // ─── CALENDAR SHARING ────────────────────────────────────────────────────────
  // The gate for reading someone else's availability. Being contacts is not enough.
  for (const other of [marko, ana].filter((u): u is NonNullable<typeof u> => Boolean(u))) {
    const contact = await prisma.contact.findFirst({
      where: {
        OR: [
          { requesterId: demo.id, addresseeId: other.id },
          { requesterId: other.id, addresseeId: demo.id },
        ],
      },
    });
    if (contact) {
      await prisma.contact.update({
        where: { id: contact.id },
        data: { status: 'accepted', sharedCalendar: true },
      });
    } else {
      await prisma.contact.create({
        data: {
          requesterId: demo.id,
          addresseeId: other.id,
          status: 'accepted',
          sharedCalendar: true,
        },
      });
    }
  }

  // ─── INVITATIONS FROM MARKO TO DEMO ──────────────────────────────────────────
  const invitedTitles = ['Radionica o arhitekturi', 'Retrospektiva izdanja', 'Radionica sa klijentom, prvi dan'];
  for (const title of invitedTitles) {
    const eventId = created[title];
    if (!eventId) continue;
    const existing = await prisma.eventGuest.findFirst({ where: { eventId, userId: demo.id } });
    if (!existing) {
      await prisma.eventGuest.create({ data: { eventId, userId: demo.id, status: 'pending' } });
    }
    const body = `Marko Marković vas je pozvao na događaj „${title}“.`;
    const seen = await prisma.notification.findFirst({ where: { userId: demo.id, body } });
    if (!seen) {
      await prisma.notification.create({
        data: { userId: demo.id, title: 'Poziv na događaj', body, kind: 'event_invite', entityId: eventId },
      });
    }
  }

  for (const title of ['Preseliti bazu na Postgres 16', 'Popraviti nestabilne integracione testove']) {
    const taskId = taskIds[title];
    if (!taskId) continue;
    const existing = await prisma.taskGuest.findFirst({ where: { taskId, userId: demo.id } });
    if (!existing) {
      await prisma.taskGuest.create({ data: { taskId, userId: demo.id, status: 'pending' } });
    }
  }

  // ─── REMINDER TODAY AT 18:15 ─────────────────────────────────────────────────
  const reminderTime = at(0, 18, 15);
  const target =
    (await prisma.task.findFirst({
      where: { userId: demo.id, status: { not: 'done' } },
      orderBy: { createdAt: 'asc' },
    })) ?? null;
  if (!target) {
    console.warn('! demo has no open task — reminder skipped.');
  } else {
    const existing = await prisma.reminder.findFirst({
      where: { userId: demo.id, taskId: target.id, reminderTime },
    });
    if (!existing) {
      await prisma.reminder.create({
        data: {
          userId: demo.id,
          taskId: target.id,
          reminderTime,
          message: `Podsjetnik 18:15 — ${target.title}`,
        },
      });
    }
    const late = reminderTime.getTime() < Date.now();
    console.log(
      `✓ Reminder ${reminderTime.toLocaleString()} → "${target.title}"${late ? '  (already past — it will not ring today)' : ''}`,
    );
  }

  console.log(`✓ Marko: ${Object.keys(created).length} events, ${Object.keys(taskIds).length} tasks.`);
  console.log('✓ Calendar sharing ON with Marko and Ana.');
  console.log(`✓ ${invitedTitles.length} pending event invitations + 2 task invitations sent to nikola.jovanovic@aph.local.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
