/**
 * Seed data for local development + demos.
 *
 * Wipes every user (cascades to all their tasks/events/guests/reminders/chats) and recreates a
 * fresh, self-consistent dataset — so `pnpm db:reset` / `pnpm fresh` always give the same demo
 * state. All timestamps are relative to "now", so tasks/events stay today/this-week on every run.
 *
 * Logins (all share password: demo1234):
 *   nikola.jovanovic@aph.local   — main demo account, richest dataset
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
    prisma.user.create({ data: { email: 'nikola.jovanovic@aph.local', passwordHash, fullName: 'Nikola Jovanović' } }),
    prisma.user.create({ data: { email: 'ana@aph.local', passwordHash, fullName: 'Ana Anić' } }),
    prisma.user.create({ data: { email: 'marko@aph.local', passwordHash, fullName: 'Marko Marković' } }),
    prisma.user.create({ data: { email: 'stefan@aph.local', passwordHash, fullName: 'Stefan Đorđević' } }),
    prisma.user.create({ data: { email: 'lena@aph.local', passwordHash, fullName: 'Lena Petrović' } }),
  ]);

  // ─── CATEGORIES ──────────────────────────────────────────────────────────────

  const [catWork, catPersonal, catStudy, catHealth, catFinance] = await Promise.all([
    prisma.category.create({ data: { userId: demo.id, name: 'Posao', color: '#6366f1' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Lično', color: '#f59e0b' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Fakultet', color: '#10b981' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Zdravlje', color: '#ec4899' } }),
    prisma.category.create({ data: { userId: demo.id, name: 'Finansije', color: '#f97316' } }),
  ]);

  const [anaWork, anaPersonal] = await Promise.all([
    prisma.category.create({ data: { userId: ana.id, name: 'Posao', color: '#6366f1' } }),
    prisma.category.create({ data: { userId: ana.id, name: 'Lično', color: '#f59e0b' } }),
  ]);

  const [markoWork, markoDev] = await Promise.all([
    prisma.category.create({ data: { userId: marko.id, name: 'Posao', color: '#6366f1' } }),
    prisma.category.create({ data: { userId: marko.id, name: 'Razvoj', color: '#3b82f6' } }),
  ]);

  await prisma.category.create({ data: { userId: lena.id, name: 'Istraživanje', color: '#8b5cf6' } });

  // ─── TASKS — demo user ────────────────────────────────────────────────────────
  // Cover every combination of status × priority, plus overdue / today / future / no-date.

  const tasks = await Promise.all([
    // in_progress + high
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Napisati uvod diplomskog rada',
        description: 'Prva verzija uvodnog poglavlja, kontekst, motivacija i pregled strukture.',
        status: 'in_progress', priority: 'high', dueDate: at(1, 18),
      },
    }),
    // in_progress + medium
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catWork.id,
        title: 'Pripremiti slajdove za retrospektivu',
        description: 'Šta je prošlo dobro, gde smo zapeli, predlozi za sledeći ciklus.',
        status: 'in_progress', priority: 'medium', dueDate: at(2, 10),
      },
    }),
    // in_progress + low
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Srediti fajlove na radnoj površini',
        status: 'in_progress', priority: 'low', dueDate: at(5, 20),
      },
    }),

    // pending + high (overdue)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catFinance.id,
        title: 'Platiti struju i internet',
        description: 'Rok je bio juče, kasni dva dana.',
        status: 'pending', priority: 'high', dueDate: at(-1, 12),
      },
    }),
    // pending + high (today)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Kupiti namirnice',
        description: 'Mleko, jaja, hleb, povrće.',
        status: 'pending', priority: 'high', dueDate: at(0, 19),
      },
    }),
    // pending + medium (this week)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Pripremiti izlaganje za simpozijum',
        description: 'Izlaganje od 20 minuta o agentima zasnovanim na jezičkim modelima.',
        status: 'pending', priority: 'medium', dueDate: at(3, 12),
      },
    }),
    // pending + medium (next week)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catWork.id,
        title: 'Pregled koda, modul za prijavu',
        description: 'Pregledati implementaciju osvežavanja JWT tokena, zahtev za spajanje broj 42.',
        status: 'pending', priority: 'medium', dueDate: at(8, 10),
      },
    }),
    // pending + low (no due date)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Pročitati knjigu o projektovanju softvera',
        status: 'pending', priority: 'low',
      },
    }),
    // pending + low (far future)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catHealth.id,
        title: 'Zakazati sistematski pregled',
        status: 'pending', priority: 'low', dueDate: at(30, 9),
      },
    }),

    // done + high
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Predati prijavu teme diplomskog rada',
        description: 'Potpisano i overeno kod mentora.',
        status: 'done', priority: 'high',
      },
    }),
    // done + medium
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catWork.id,
        title: 'Postaviti automatsko isporučivanje',
        description: 'GitHub Actions i Docker, isporuka na test okruženje.',
        status: 'done', priority: 'medium',
      },
    }),
    // done + medium
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catStudy.id,
        title: 'Pročitati rad o agentima (arXiv:2309.07864)',
        status: 'done', priority: 'medium',
      },
    }),
    // done + low
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catPersonal.id,
        title: 'Ažurirati LinkedIn profil',
        status: 'done', priority: 'low',
      },
    }),
    // done + high (overdue when done — shows it was rescued)
    prisma.task.create({
      data: {
        userId: demo.id, categoryId: catFinance.id,
        title: 'Predati poresku prijavu',
        description: 'Predato sa jednim danom zakašnjenja.',
        status: 'done', priority: 'high', dueDate: at(-3, 17),
      },
    }),

    // no category, pending + high
    prisma.task.create({
      data: {
        userId: demo.id,
        title: 'Odgovoriti mentoru na mejl',
        description: 'Potvrditi termin konsultacija za petak.',
        status: 'pending', priority: 'high', dueDate: at(0, 14),
        showOnCalendar: false,
      },
    }),
  ]);

  // ─── TASKS — ana ─────────────────────────────────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: ana.id, categoryId: anaWork.id, title: 'Napisati izveštaj o sprintu', status: 'in_progress', priority: 'high', dueDate: at(1, 17) } }),
    prisma.task.create({ data: { userId: ana.id, categoryId: anaWork.id, title: 'Pregledati predloge dizajna interfejsa', status: 'pending', priority: 'medium', dueDate: at(2, 12) } }),
    prisma.task.create({ data: { userId: ana.id, categoryId: anaPersonal.id, title: 'Prijava na časove joge', status: 'pending', priority: 'low', dueDate: at(4, 18) } }),
    prisma.task.create({ data: { userId: ana.id, categoryId: anaWork.id, title: 'Isporučiti hitnu ispravku v1.3.1', status: 'done', priority: 'high' } }),
  ]);

  // ─── TASKS — marko ───────────────────────────────────────────────────────────

  const markoTasks = await Promise.all([
    prisma.task.create({ data: { userId: marko.id, categoryId: markoWork.id, title: 'Priprema sastanka sa klijentom', status: 'pending', priority: 'high', dueDate: at(1, 10) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Preurediti servis za prijavu', description: 'Izdvojiti rad sa tokenima u poseban modul.', status: 'in_progress', priority: 'medium', dueDate: at(5, 17) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Napisati testove za parser', status: 'pending', priority: 'low' } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoWork.id, title: 'Beleške sa mesečnog sastanka tima', status: 'done', priority: 'medium' } }),
    // Spread across today → next month so a demo of "his whole week / whole month" has content.
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Preseliti bazu na Postgres 16', description: 'Izvoz, nadogradnja, provera indeksa.', status: 'in_progress', priority: 'high', dueDate: at(0, 16) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoWork.id, title: 'Predlog kvartalnog budžeta', status: 'pending', priority: 'high', dueDate: at(6, 12) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Popraviti nestabilne integracione testove', description: 'Grupa testova za kalendar pada u jednom od pet pokretanja.', status: 'pending', priority: 'medium', dueDate: at(9, 15) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoDev.id, title: 'Nadograditi izvršioce na CI serveru', status: 'pending', priority: 'low', dueDate: at(17, 11) } }),
    prisma.task.create({ data: { userId: marko.id, categoryId: markoWork.id, title: 'Pripremiti uputstvo za praktikanta', status: 'pending', priority: 'medium', dueDate: at(24, 10) } }),
  ]);

  // ─── TASKS — stefan (new user, minimal) ──────────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: stefan.id, title: 'Upoznati se sa kontrolnom tablom', status: 'in_progress', priority: 'low' } }),
    prisma.task.create({ data: { userId: stefan.id, title: 'Postaviti prvi projekat', status: 'pending', priority: 'medium' } }),
  ]);

  // ─── TASKS — lena (power user, mostly done) ──────────────────────────────────

  await Promise.all([
    prisma.task.create({ data: { userId: lena.id, title: 'Pregled literature, prvo poglavlje', status: 'done', priority: 'high' } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Pregled literature, drugo poglavlje', status: 'done', priority: 'high' } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Pregled literature, treće poglavlje', status: 'done', priority: 'medium' } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Nacrt poglavlja o metodologiji', status: 'in_progress', priority: 'high', dueDate: at(2, 20) } }),
    prisma.task.create({ data: { userId: lena.id, title: 'Analiza rezultata', status: 'pending', priority: 'high', dueDate: at(7, 16) } }),
  ]);

  // ─── CALENDAR EVENTS — demo ───────────────────────────────────────────────────

  const mentorMeeting = await prisma.calendarEvent.create({
    data: {
      userId: demo.id,
      title: 'Konsultacije kod mentora',
      startTime: at(0, 15), endTime: at(0, 16),
      location: 'FTN, kabinet 305',
      description: 'Pregled napretka na poglavljima 1 do 3.',
    },
  });

  await Promise.all([
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Teretana',
        startTime: at(1, 7), endTime: at(1, 8, 30),
        location: 'Sportski centar Sajmište',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Planiranje sprinta',
        startTime: at(1, 10), endTime: at(1, 11, 30),
        location: 'Google Meet',
        description: 'Raspodela obaveza za naredne dve nedelje.',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Simpozijum na fakultetu',
        startTime: at(3, 9), endTime: at(3, 17),
        location: 'Amfiteatar, Fakultet tehničkih nauka',
        description: 'Izlaganje rada o agentima.',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Rok za predaju diplomskog rada',
        startTime: at(4, 0), endTime: at(4, 23, 59),
        isAllDay: true,
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Nedeljni sastanak tima',
        startTime: at(0, 11), endTime: at(0, 11, 45),
        location: 'Slack poziv',
        description: 'Ponavlja se svakog ponedeljka.',
        recurrenceRule: 'FREQ=WEEKLY;BYDAY=MO',
        recurrenceUntil: at(90, 12),
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Jutarnji sastanak',
        startTime: at(0, 9, 30), endTime: at(0, 9, 45),
        recurrenceRule: 'FREQ=DAILY',
        recurrenceUntil: at(30, 9, 30),
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Pregled kod zubara',
        startTime: at(10, 14), endTime: at(10, 15),
        location: 'Dr Popović, Bulevar oslobođenja 45',
      },
    }),
    prisma.calendarEvent.create({
      data: {
        userId: demo.id, title: 'Mesečni pregled budžeta',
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
      userId: ana.id, title: 'Kafa sa Anom',
      startTime: at(2, 11), endTime: at(2, 12),
      location: 'Kafeterija u centru',
    },
  });
  await prisma.eventGuest.create({ data: { eventId: anaCoffee.id, userId: demo.id, status: 'pending' } });

  // marko invites demo (accepted) — shows on demo's grid as invited (mint) event
  const markoLunch = await prisma.calendarEvent.create({
    data: {
      userId: marko.id, title: 'Ručak sa timom',
      startTime: at(3, 13), endTime: at(3, 14),
      location: 'Restoran Šaran',
    },
  });
  await prisma.eventGuest.create({ data: { eventId: markoLunch.id, userId: demo.id, status: 'accepted' } });

  // ─── MARKO'S OWN CALENDAR ────────────────────────────────────────────────────
  // Timed, non-all-day events are what free/busy counts, so these are what a demo of "check
  // Marko's availability this week / this month" actually shows. They run from today into next
  // month, with a couple of deliberately free days so "he is free on…" has something to say.

  const markoEvents = await Promise.all([
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Poziv sa klijentom', startTime: at(0, 9), endTime: at(0, 10), location: 'Zoom' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Zajednički pregled koda', startTime: at(0, 13, 30), endTime: at(0, 14, 30), location: 'Meet' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Radionica o arhitekturi', startTime: at(1, 11), endTime: at(1, 13), location: 'Kancelarija, soba 2' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Razgovor sa kandidatom', startTime: at(2, 10), endTime: at(2, 11), location: 'Meet' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Retrospektiva izdanja', startTime: at(4, 15), endTime: at(4, 16), location: 'Slack poziv' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Radionica sa klijentom, prvi dan', startTime: at(7, 9), endTime: at(7, 17), location: 'Kod klijenta' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Radionica sa klijentom, drugi dan', startTime: at(8, 9), endTime: at(8, 15), location: 'Kod klijenta' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Proba izlaganja', startTime: at(12, 14), endTime: at(12, 15, 30), location: 'Office' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Sastanak o infrastrukturi', startTime: at(16, 10), endTime: at(16, 11), location: 'Meet' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Prikaz rezultata upravi', startTime: at(21, 13), endTime: at(21, 14, 30), location: 'Centrala, sala za sastanke' } }),
    prisma.calendarEvent.create({ data: { userId: marko.id, title: 'Jutarnji sastanak, Marko', startTime: at(0, 8, 45), endTime: at(0, 9), recurrenceRule: 'FREQ=DAILY', recurrenceUntil: at(40, 9) } }),
  ]);

  // Marko invites demo to several of his events — the pending ones drive the invitation banner
  // and the notifications "Invitations" tab, which is what a live demo needs to show.
  const [, , markoWorkshopEvent, , markoRetro, markoClientDay1] = markoEvents;
  await prisma.eventGuest.createMany({
    data: [
      { eventId: markoWorkshopEvent.id, userId: demo.id, status: 'pending' },
      { eventId: markoRetro.id, userId: demo.id, status: 'pending' },
      { eventId: markoClientDay1.id, userId: demo.id, status: 'pending' },
    ],
  });
  await prisma.notification.createMany({
    data: [
      { userId: demo.id, title: 'Pozvani ste na događaj „Radionica o arhitekturi”', body: null, kind: 'event_invite', entityId: markoWorkshopEvent.id },
      { userId: demo.id, title: 'Pozvani ste na događaj „Retrospektiva izdanja”', body: null, kind: 'event_invite', entityId: markoRetro.id },
      { userId: demo.id, title: 'Pozvani ste na događaj „Radionica sa klijentom, prvi dan”', body: null, kind: 'event_invite', entityId: markoClientDay1.id },
    ],
  });

  // Marko also invites demo to collaborate on two of his tasks (task invitations tab).
  await prisma.taskGuest.createMany({
    data: [
      { taskId: markoTasks[4].id, userId: demo.id, status: 'pending' },
      { taskId: markoTasks[6].id, userId: demo.id, status: 'pending' },
    ],
  });

  // lena invites demo (declined)
  const lenaWorkshop = await prisma.calendarEvent.create({
    data: {
      userId: lena.id, title: 'Radionica o metodama istraživanja',
      startTime: at(5, 14), endTime: at(5, 17),
      location: 'Onlajn, Zoom',
    },
  });
  await prisma.eventGuest.create({ data: { eventId: lenaWorkshop.id, userId: demo.id, status: 'declined' } });

  // ─── CONTACTS ─────────────────────────────────────────────────────────────────

  // demo ↔ ana: accepted friendship (one row per pair — toDto resolves "other" side correctly).
  // sharedCalendar is what actually unlocks free/busy and "their calendar" views: without it,
  // asking about a contact's availability is refused no matter how friendly the contact row is.
  await prisma.contact.createMany({
    data: [
      { requesterId: demo.id, addresseeId: ana.id, status: 'accepted', sharedCalendar: true },
    ],
    skipDuplicates: true,
  });

  // demo ↔ marko: accepted friendship, calendars shared both ways
  await prisma.contact.createMany({
    data: [
      { requesterId: demo.id, addresseeId: marko.id, status: 'accepted', sharedCalendar: true },
    ],
    skipDuplicates: true,
  });

  // ─── REMINDERS — demo ────────────────────────────────────────────────────────

  await prisma.reminder.createMany({
    data: [
      // Fires in ~3 min — watch it appear live
      { userId: demo.id, taskId: tasks[0].id, reminderTime: inMinutes(3), message: 'Vreme je za uvod diplomskog rada.' },
      // Tomorrow morning — upcoming
      { userId: demo.id, taskId: tasks[1].id, reminderTime: at(1, 9), message: 'Danas pripremiti slajdove za retrospektivu.' },
      // Already sent (isSent: true) — confirms the sent-state path
      { userId: demo.id, taskId: tasks[3].id, reminderTime: at(-1, 11), isSent: true, inAppSent: true, message: 'Danas platiti račune.' },
      // Email channel enabled
      { userId: demo.id, taskId: tasks[5].id, reminderTime: at(3, 9), channelEmail: true, message: 'Izlaganje je sutra, provera pripreme.' },
      // Event-based reminder
      { userId: demo.id, eventId: mentorMeeting.id, reminderTime: inMinutes(60), message: 'Konsultacije kod mentora za sat vremena.' },
      // Today 18:15 — the fixed-time alarm to demo live on stage.
      { userId: demo.id, taskId: tasks[4].id, reminderTime: at(0, 18, 15), message: 'Podsetnik 18:15, kupovina namirnica.' },
    ],
  });

  // ─── NOTIFICATIONS — demo ────────────────────────────────────────────────────

  await prisma.notification.createMany({
    data: [
      // Unread — will show badge
      { userId: demo.id, title: 'Kupiti namirnice', body: 'Prodavnica se zatvara u 20, kupovina pre povratka kući.', kind: 'reminder', entityId: tasks[4].id },
      { userId: demo.id, title: 'Platiti struju i internet', body: 'Rok za oba računa ističe danas.', kind: 'reminder', entityId: tasks[3].id },
      // Read — no badge contribution
      { userId: demo.id, title: 'Ana Anić prihvata poziv za „Kafa sa Anom”', body: null, kind: 'rsvp_response', readAt: at(-1, 17) },
      { userId: demo.id, title: 'Pozvani ste na događaj „Kafa sa Anom”', body: null, kind: 'event_invite', readAt: at(-1, 9) },
    ],
  });

  // ─── CHAT SESSIONS — demo ────────────────────────────────────────────────────

  const session1 = await prisma.chatSession.create({
    data: { userId: demo.id, title: 'Kreiranje obaveze' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session1.id, role: 'user', content: 'Dodaj mi obavezu da kupim namirnice danas u 19 časova.' },
      { sessionId: session1.id, role: 'assistant', content: 'Dodao sam obavezu „Kupiti namirnice“ sa rokom danas u 19:00.', toolCalls: [{ tool: 'create_task', ok: true, summary: "Kreirana obaveza „Kupiti namirnice“, rok danas u 19:00." }] },
    ],
  });

  const session2 = await prisma.chatSession.create({
    data: { userId: demo.id, title: 'Pregled rasporeda za danas' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session2.id, role: 'user', content: 'Šta mi je danas u rasporedu?' },
      {
        sessionId: session2.id, role: 'assistant',
        content: 'Danas imate jutarnji sastanak u 09:30 i konsultacije kod mentora u 15:00, kabinet 305. Obaveza „Kupiti namirnice“ ističe u 19:00. Račun za struju je u kašnjenju. Da postavim podsetnik?',
        toolCalls: [{ tool: 'get_schedule', ok: true, summary: 'Učitan raspored za danas.' }],
      },
      { sessionId: session2.id, role: 'user', content: 'Da, podseti me za račun za pola sata.' },
      {
        sessionId: session2.id, role: 'assistant',
        content: 'Podsetnik za račun za struju postavljen je za 30 minuta.',
        toolCalls: [{ tool: 'create_reminder', ok: true, summary: 'Postavljen podsetnik za račun za struju.' }],
      },
    ],
  });

  const session3 = await prisma.chatSession.create({
    data: { userId: demo.id, title: 'Završavanje obaveze kroz razgovor' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: session3.id, role: 'user', content: 'Predao sam prijavu teme, označi tu obavezu kao završenu.' },
      {
        sessionId: session3.id, role: 'assistant',
        content: 'Obaveza „Predati prijavu teme diplomskog rada“ označena je kao završena.',
        toolCalls: [{ tool: 'update_task_status', ok: true, summary: "Obaveza „Predati prijavu teme diplomskog rada“ označena kao završena." }],
      },
    ],
  });

  // ─── CHAT SESSIONS — ana ─────────────────────────────────────────────────────

  const anaSession = await prisma.chatSession.create({
    data: { userId: ana.id, title: 'Podsetnik za izveštaj' },
  });
  await prisma.chatMessage.createMany({
    data: [
      { sessionId: anaSession.id, role: 'user', content: 'Podseti me da predam izveštaj o sprintu sutra u 17 časova.' },
      {
        sessionId: anaSession.id, role: 'assistant',
        content: 'Podsetnik za obavezu „Napisati izveštaj o sprintu“ postavljen je za sutra u 17:00.',
        toolCalls: [{ tool: 'create_reminder', ok: true, summary: 'Kreiran podsetnik za izveštaj o sprintu.' }],
      },
    ],
  });

  console.log('✓ Seed complete.');
  console.log('  Users (password: demo1234):');
  console.log('    nikola.jovanovic@aph.local  — main account (15 tasks, 9 events, reminders, notifications, 3 chat sessions)');
  console.log('    ana@aph.local   — 4 tasks, invites demo');
  console.log('    marko@aph.local — 9 tasks, 11 events, calendar shared with demo, 3 event + 2 task invites sent to demo');
  console.log('    stefan@aph.local — 2 tasks (new user feel)');
  console.log('    lena@aph.local  — 5 tasks (power user, mostly done)');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
