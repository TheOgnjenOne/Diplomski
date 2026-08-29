import { TASK_PRIORITIES, TASK_STATUSES } from '@aph/types';
import { z } from 'zod';

export const taskSchema = z
  .object({
    title: z.string().min(1, 'Title is required.').max(255, 'Maximum 255 characters.'),
    description: z.string().max(2000, 'Maximum 2000 characters.').optional().or(z.literal('')),
    status: z.enum(TASK_STATUSES),
    priority: z.enum(TASK_PRIORITIES),
    startDate: z.string().optional().or(z.literal('')),
    dueDate: z.string().optional().or(z.literal('')),
    categoryId: z.string().optional().or(z.literal('')),
    showOnCalendar: z.boolean(),
    isPrivate: z.boolean(),
  })
  .refine(
    (v) => !v.startDate || !v.dueDate || new Date(v.startDate) <= new Date(v.dueDate),
    { message: 'Start date must be before the due date.', path: ['startDate'] },
  );

export type TaskFormValues = z.infer<typeof taskSchema>;
