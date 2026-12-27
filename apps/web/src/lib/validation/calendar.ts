import { RECURRENCE_PRESETS } from '@aph/types';
import { z } from 'zod';

export const eventSchema = z
  .object({
    title: z.string().min(1, 'Title is required.').max(255, 'Maximum 255 characters.'),
    startTime: z.string().min(1, 'Start time is required.'),
    endTime: z.string().optional().or(z.literal('')),
    location: z.string().max(255, 'Maximum 255 characters.').optional().or(z.literal('')),
    description: z.string().max(2000, 'Maximum 2000 characters.').optional().or(z.literal('')),
    isAllDay: z.boolean(),
    recurrencePreset: z.enum(RECURRENCE_PRESETS).default('none'),
    recurrenceUntil: z.string().optional().or(z.literal('')),
    isPrivate: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (v.isAllDay) return;
    if (!v.endTime) {
      ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End time is required.' });
      return;
    }
    if (new Date(v.endTime) <= new Date(v.startTime)) {
      ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'End must be after the start.' });
    }
  });

export type EventFormValues = z.infer<typeof eventSchema>;
