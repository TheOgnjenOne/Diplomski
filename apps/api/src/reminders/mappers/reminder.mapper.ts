import type { Reminder } from '@aph/types';
import type { ReminderWithTargets } from '../reminder-repository.interface';

/** Maps the persistence entity (+ eager target) to the public contract (dates → ISO strings). */
export function toReminderDto(reminder: ReminderWithTargets): Reminder {
  return {
    id: reminder.id,
    reminderTime: reminder.reminderTime.toISOString(),
    message: reminder.message,
    channelInApp: reminder.channelInApp,
    channelEmail: reminder.channelEmail,
    isSent: reminder.isSent,
    task: reminder.task ? { id: reminder.task.id, title: reminder.task.title } : null,
    event: reminder.event ? { id: reminder.event.id, title: reminder.event.title } : null,
    createdAt: reminder.createdAt.toISOString(),
  };
}
