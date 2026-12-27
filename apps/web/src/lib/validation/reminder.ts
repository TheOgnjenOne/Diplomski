import { z } from 'zod';

export const reminderSchema = z
  .object({
    /** 'task' | 'event' — which target type is selected */
    targetType: z.enum(['task', 'event']),
    taskId: z.string().optional(),
    eventId: z.string().optional(),
    reminderTime: z.string().min(1, 'Reminder time is required.'),
    message: z.string().optional(),
    channelInApp: z.boolean(),
    channelEmail: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.targetType === 'task' && !v.taskId) {
      ctx.addIssue({ code: 'custom', path: ['taskId'], message: 'Select a task.' });
    }
    if (v.targetType === 'event' && !v.eventId) {
      ctx.addIssue({ code: 'custom', path: ['eventId'], message: 'Select an event.' });
    }
    if (!v.channelInApp && !v.channelEmail) {
      ctx.addIssue({ code: 'custom', path: ['channelInApp'], message: 'Enable at least one channel.' });
    }
    if (v.reminderTime && new Date(v.reminderTime).getTime() <= Date.now()) {
      ctx.addIssue({ code: 'custom', path: ['reminderTime'], message: 'Time must be in the future.' });
    }
  });

export type ReminderFormValues = z.infer<typeof reminderSchema>;
