import { z } from 'zod';

/**
 * Messages are i18n keys, not literals — the form resolves them through `t()` at render time,
 * so the same schema serves both locales. Zod runs outside React, so it can't call the hook itself.
 */
export const loginSchema = z.object({
  email: z.string().email('auth.emailInvalid'),
  password: z.string().min(1, 'auth.passwordRequired'),
});

export const registerSchema = z.object({
  fullName: z.string().max(100).optional().or(z.literal('')),
  email: z.string().email('auth.emailInvalid'),
  password: z.string().min(8, 'auth.passwordTooShort'),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
