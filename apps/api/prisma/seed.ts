/**
 * Seed data for local development + demos.
 *
 * Wipes every user (cascades to all their tasks/events/guests/reminders/chats) and recreates a
 * fresh, self-consistent dataset — so `pnpm db:reset` / `pnpm fresh` always give the same demo
 * state. All timestamps are relative to "now", so tasks/events stay today/this-week on every run.
 *
 * Logins (all share password: demo1234):
 *   demo@aph.local   — main demo account, richest dataset
 *   ana@aph.local    — second user, active task board + invites demo
 *   marko@aph.local  — third user, accepted invitations
 *   stefan@aph.local — fourth user, minimal data (new user feel)
 *   lena@aph.local   — fifth user, mostly done tasks (power user feel)
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const PASSWORD = 'demo1234';

/** A local Date `dayOffset` days from today at `hour:minute` (local wall time). */
function at(dayOffset: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/** `minutesFromNow` ms in the future. */
function inMinutes(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}

async function main(): Promise<void> {
  // Clean slate — deleting users cascades to every owned row (FK onDelete: Cascade).
  await prisma.user.deleteMany({});

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const [demo, ana, marko, stefan, lena] = await Promise.all([
    prisma.user.create({ data: { email: 'demo@aph.local', passwordHash, fullName: 'Demo Korisnik' } }),
    prisma.user.create({ data: { email: 'ana@aph.local', passwordHash, fullName: 'Ana Anić' } }),
    prisma.user.create({ data: { email: 'marko@aph.local', passwordHash, fullName: 'Marko Marković' } }),
    prisma.user.create({ data: { email: 'stefan@aph.local', passwordHash, fullName: 'Stefan Đorđević' } }),
    prisma.user.create({ data: { email: 'lena@aph.local', passwordHash, fullName: 'Lena Petrović' } }),
  ]);

  // ─── CATEGORIES ──────────────────────────────────────────────────────────────

  const [catWork, catPersonal, catStudy, catHealth, catFinance] = await Promise.all([
    prisma.category.create({ data: { userId: demo.id, name: 'Work', color: '#6366f1' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Personal', color: '#f59e0b' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Study', color: '#10b981' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Health', color: '#ec4899' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Finance', color: '#f97316' } }),
  ]);

  const [anaWork, anaPersonal] = await Promise.all([
    prisma.category.create({ data: { userId: ana.id, name: 'Work', color: '#6366f1' } }),
    prisma.category.create({ data: { userId: ana.id, name: 'Personal', color: '#f59e0b' } }),
  ]);

  const [markoWork, markoDev] = await Promise.all([
    prisma.category.create({ data: { userId: marko.id, name: 'Work', color: '#6366f1' } }),
    prisma.category.create({ data: { userId: marko.id, name: 'Development', color: '#3b82f6' } }),
  ]);

  await prisma.category.create({ data: { userId: lena.id, name: 'Research', color: '#8b5cf6' } });

  // ─── TASKS — demo user ────────────────────────────────────────────────────────
  // Cover every combination of status × priority, plus overdue / today / future / no-date.

  const tasks = await Promise.all([
    // in_progress + high
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Write thesis introduction',
        description: 'First draft of the introductory chapter — background, motivation, structure.',
        status: 'in_progress', priority: 'high', dueDate: at(1, 18),
      },
    }),
    // in_progress + medium
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catWork.id,
        title: 'Prepare Q3 retrospective slides',
        description: 'Cover what went well, blockers, and team improvements.',
        status: 'in_progress', priority: 'medium', dueDate: at(2, 10),
      },
    }),
    // in_progress + low
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Organise desktop files',
        status: 'in_progress', priority: 'low', dueDate: at(5, 20),
      },
    }),

    // pending + high (overdue)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catFinance.id,
        title: 'Pay electricity & internet bill',
        description: 'Struja i internet — deadline was yesterday.',
        status: 'pending', priority: 'high', dueDate: at(-1, 12),
      },
    }),
    // pending + high (today)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Buy groceries',
        description: 'Milk, eggs, bread, vegetables.',
        status: 'pending', priority: 'high', dueDate: at(0, 19),
      },
    }),
    // pending + medium (this week)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Prepare conference presentation',
        description: '20-minute talk on AI agents for the faculty symposium.',
        status: 'pending', priority: 'medium', dueDate: at(3, 12),
      },
    }),
    // pending + medium (next week)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catWork.id,
        title: 'Code review — auth module',
        description: 'Review JWT refresh-token implementation PR #42.',
        status: 'pending', priority: 'medium', dueDate: at(8, 10),
      },
    }),
    // pending + low (no due date)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Read "The Pragmatic Programmer"',
        status: 'pending', priority: 'low',
      },
    }),
    // pending + low (far future)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catHealth.id,
        title: 'Schedule annual health check',
        status: 'pending', priority: 'low', dueDate: at(30, 9),
      },
    }),

    // done + high
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Submit thesis topic form',
        description: 'Signed and stamped by mentor.',
        status: 'done', priority: 'high',
      },
    }),
    // done + medium
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catWork.id,
        title: 'Set up CI/CD pipeline',
        description: 'GitHub Actions + Docker deploy to staging.',
        status: 'done', priority: 'medium',
      },
    }),
    // done + medium
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Read paper on AI agents (arXiv:2309.07864)',
        status: 'done', priority: 'medium',
      },
    }),
    // done + low
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Update LinkedIn profile',
        status: 'done', priority: 'low',
      },
    }),
    // done + high (overdue when done — shows it was rescued)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catFinance.id,
        title: 'File tax return',
        description: 'Completed a day late but submitted.',
        status: 'done', priority: 'high', dueDate: at(-3, 17),
      },
    }),

    // no category, pending + high
    prisma.task.create({
      data: {
        userId: demo.id,
        title: 'Reply to mentor email',
        description: 'Confirm meeting time for Friday.',
        status: 'pending', priority: 'high', dueDate: at(0, 14),
        showOnCalendar: false,
      },
    }),
  ]);

  // ─── TASKS — ana ─────────────────────────────────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: ana.id, categoryId: anaWork.id, title: 'Write sprint report', status: 'in_progress', priority: 'high', dueDate: at(1, 17) } }),
    prisma.task.create({ data: { userId: ana.id, categoryId: anaWork.id, title: 'Review UI design mockups', status: 'pending', priority: 'medium', dueDate: at(2, 12) } }),
    prisma.task.create({ data: { userId: ana.id, categoryId: anaPersonal.id, title: 'Yoga class registration', status: 'pending', priority: 'low', dueDate: at(4, 18) } }),
    prisma.task.create({ data: { userId: ana.id, categoryId: anaWork.id, title: 'Deploy hotfix v1.3.1', status: 'done', priority: 'high' } }),
  ]);

  // ─── TASKS — marko ───────────────────────────────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: marko.id, categoryId: markoWork.id, title: 'Client meeting prep', status: 'pending', priority: 'high', dueDate: at(1, 10) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Refactor auth service', description: 'Extract token logic into separate module.', status: 'in_progress', priority: 'medium', dueDate: at(5, 17) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Write unit tests for parser', status: 'pending', priority: 'low' } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoWork.id, title: 'Monthly team standup notes', status: 'done', priority: 'medium' } }),
  ]);

  // ─── TASKS — stefan (new user, minimal) ──────────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: stefan.id, title: 'Explore dashboard features', status: 'in_progress', priority: 'low' } }),
    prisma.task.create({ data: { userId: stefan.id, title: 'Set up first project', status: 'pending', priority: 'medium' } }),
  ]);

  // ─── TASKS — lena (power user, mostly done) ──────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: lena.id, title: 'Literature review chapter 1', status: 'done', priority: 'high' } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Literature review chapter 2', status: 'done', priority: 'high' } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Literature review chapter 3', status: 'done', priority: 'medium' } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Methodology section draft', status: 'in_progress', priority: 'high', dueDate: at(2, 20) } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Results analysis', status: 'pending', priority: 'high', dueDate: at(7, 16) } }),
  ]);

  // ─── CALENDAR EVENTS — demo ───────────────────────────────────────────────────

  const mentorMeeting = await prisma.calendarEvent.create({
    data: {
      userId: demo.id,
      title: 'Mentor meeting',
      startTime: at(0, 15), endTime: at(0, 16),
      location: 'FTN, room 305',
      description: 'Progress check on thesis chapters 1–3.',
    },
  });

  await Promise.all([
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Gym session',
        startTime: at(1, 7), endTime: at(1, 8, 30),
        location: 'FitPass – Arena',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Sprint planning',
        startTime: at(1, 10), endTime: at(1, 11, 30),
        location: 'Google Meet',
        description: 'Plan tasks for the upcoming two-week sprint.',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Faculty symposium',
        startTime: at(3, 9), endTime: at(3, 17),
        location: 'Aula, Faculty of Technical Sciences',
        description: 'Present AI agent paper.',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Thesis submission deadline',
        startTime: at(4, 0), endTime: at(4, 23, 59),
        isAllDay: true,
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Weekly team sync',
        startTime: at(0, 11), endTime: at(0, 11, 45),
        location: 'Slack Huddle',
        description: 'Recurring Monday standup.',
        recurrenceRule: 'FREQ=WEEKLY;BYDAY=MO',
        recurrenceUntil: at(90, 12),
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Daily standup',
        startTime: at(0, 9, 30), endTime: at(0, 9, 45),
        recurrenceRule: 'FREQ=DAILY',
        recurrenceUntil: at(30, 9, 30),
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Dentist appointment',
        startTime: at(10, 14), endTime: at(10, 15),
        location: 'Dr. Popović, Bulevar oslobođenja 45',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Monthly budget review',
        startTime: at(14, 18), endTime: at(14, 19),
        recurrenceRule: 'FREQ=MONTHLY',
      },
    }),
  ]);

  // ─── GUESTS / INVITATIONS ─────────────────────────────────────────────────────

  // demo invites ana (pending) and marko (accepted) to mentor meeting
  await prisma.eventGuest.createMany({
    data: [
      { eventId: mentorMeeting.id, userId: ana.id, status: 'pending' },
      { eventId: mentorMeeting.id, userId: marko.id, status: 'accepted' },
    ],
  });

  // ana invites demo (pending) — demo sees a pending invitation banner
  const anaCoffee = await prisma.calendarEvent.create({
    data: {
      userId: ana.id, title: 'Coffee catch-up',
      startTime: at(2, 11), endTime: at(2, 12),
      location: 'Caffè Macchiato, city centre',
    },
  });
  await prisma.eventGuest.create({ data: { eventId: anaCoffee.id, userId: demo.id, status: 'pending' } });

  // marko invites demo (accepted) — shows on demo's grid as invited (mint) event
  const markoLunch = await prisma.calendarEvent.create({
    data: {
      userId: marko.id, title: 'Team lunch',
      startTime: at(3, 13), endTime: at(3, 14),
      location: 'Restoran Šaran',
    },
  });
  await prisma.eventGuest.create({ data: { eventId: markoLunch.id, userId: demo.id, status: 'accepted' } });

  // lena invites demo (declined)
  const lenaWorkshop = await prisma.calendarEvent.create({
    data: {
      userId: lena.id, title: 'Research methods workshop',
      startTime: at(5, 14), endTime: at(5, 17),
      location: 'Online – Zoom',
    },
  });
  await prisma.eventGuest.create({ data: { eventId: lenaWorkshop.id, userId: demo.id, status: 'declined' } });

  // ─── CONTACTS ─────────────────────────────────────────────────────────────────

  // demo ↔ ana: accepted friendship (one row per pair — toDto resolves "other" side correctly)
  await prisma.contact.createMany({
    data: [
      { requesterId: demo.id, addresseeId: ana.id, status: 'accepted' },
    ],
    skipDuplicates: true,
  });

  // demo ↔ marko: accepted friendship
  await prisma.contact.createMany({
    data: [
      { requesterId: demo.id, addresseeId: marko.id, status: 'accepted' },
    ],
    skipDuplicates: true,
  });

  // ─── REMINDERS — demo ────────────────────────────────────────────────────────

  await prisma.reminder.createMany({
    data: [
      // Fires in ~3 min — watch it appear live
      { userId: demo.id, taskId: tasks[0].id, reminderTime: inMinutes(3), message: 'Time to work on the thesis introduction!' },
      // Tomorrow morning — upcoming
      { userId: demo.id, taskId: tasks[1].id, reminderTime: at(1, 9), message: 'Prepare Q3 retro slides today.' },
      // Already sent (isSent: true) — confirms the sent-state path
      { userId: demo.id, taskId: tasks[3].id, reminderTime: at(-1, 11), isSent: true, message: 'Pay your bills today!' },
      // Email channel enabled
      { userId: demo.id, taskId: tasks[5].id, reminderTime: at(3, 9), channelEmail: true, message: 'Conference presentation tomorrow — are you ready?' },
      // Event-based reminder
      { userId: demo.id, eventId: mentorMeeting.id, reminderTime: inMinutes(60), message: 'Mentor meeting in 1 hour.' },
    ],
  });

  // ─── NOTIFICATIONS — demo ────────────────────────────────────────────────────

  await prisma.notification.createMany({
    data: [
      // Unread — will show badge
      { userId: demo.id, title: 'Task due soon', body: '"Buy groceries" is due today at 19:00.', kind: 'reminder', entityId: tasks[4].id },
      { userId: demo.id, title: 'Reminder fired', body: '"Pay electricity & internet bill" reminder was sent.', kind: 'reminder', entityId: tasks[3].id },
      // Read — no badge contribution
      { userId: demo.id, title: 'Task completed', body: 'You marked "File tax return" as done.', kind: 'reminder', entityId: tasks[13].id, readAt: at(-1, 17) },
      { userId: demo.id, title: 'Event invitation', body: 'Ana Anić invited you to "Coffee catch-up".', kind: 'reminder', readAt: at(-1, 9) },
    ],
  });

  // ─── CHAT SESSIONS — demo ────────────────────────────────────────────────────

  const session1 = await prisma.chatSession.create({
    data: { userId: demo.id, title: 'Task creation flow' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session1.id, role: 'user', content: 'Create a task "Buy groceries" for today at 7 pm.' },
      { sessionId: session1.id, role: 'assistant', content: 'Done! I created the task "Buy groceries" due today at 19:00.', toolCalls: [{ tool: 'create_task', ok: true, summary: "Created 'Buy groceries' due today 19:00." }] },
    ],
  });

  const session2 = await prisma.chatSession.create({
    data: { userId: demo.id, title: 'What\'s on my schedule today?' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session2.id, role: 'user', content: 'What do I have today?' },
      {
        sessionId: session2.id, role: 'assistant',
        content: 'Today you have: a team sync at 09:30, a mentor meeting at 15:00 (room 305), and "Buy groceries" due at 19:00. The electricity bill is also overdue — want me to set a reminder?',
        toolCalls: [{ tool: 'get_schedule', ok: true, summary: 'Fetched today\'s schedule.' }],
      },
      { sessionId: session2.id, role: 'user', content: 'Yes, remind me about the bill in 30 minutes.' },
      {
        sessionId: session2.id, role: 'assistant',
        content: 'Set! You\'ll get a reminder about the electricity bill in 30 minutes.',
        toolCalls: [{ tool: 'create_reminder', ok: true, summary: 'Reminder set for electricity bill.' }],
      },
    ],
  });

  const session3 = await prisma.chatSession.create({
    data: { userId: demo.id, title: 'Mark task done via chat' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session3.id, role: 'user', content: 'I submitted the thesis topic form. Mark it as done.' },
      {
        sessionId: session3.id, role: 'assistant',
        content: 'Great work! I\'ve marked "Submit thesis topic form" as done.',
        toolCalls: [{ tool: 'update_task_status', ok: true, summary: "Marked 'Submit thesis topic form' as done." }],
      },
    ],
  });

  // ─── CHAT SESSIONS — ana ─────────────────────────────────────────────────────

  const anaSession = await prisma.chatSession.create({
    data: { userId: ana.id, title: 'Sprint report reminder' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: anaSession.id, role: 'user', content: 'Remind me to submit the sprint report tomorrow at 5 pm.' },
      {
        sessionId: anaSession.id, role: 'assistant',
        content: 'Reminder set for "Write sprint report" tomorrow at 17:00.',
        toolCalls: [{ tool: 'create_reminder', ok: true, summary: 'Sprint report reminder created.' }],
      },
    ],
  });

  console.log('✓ Seed complete.');
  console.log('  Users (password: demo1234):');
  console.log('    demo@aph.local  — main account (15 tasks, 9 events, reminders, notifications, 3 chat sessions)');
  console.log('    ana@aph.local   — 4 tasks, invites demo');
  console.log('    marko@aph.local — 4 tasks, invited to demo\'s event');
  console.log('    stefan@aph.local — 2 tasks (new user feel)');
  console.log('    lena@aph.local  — 5 tasks (power user, mostly done)');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
