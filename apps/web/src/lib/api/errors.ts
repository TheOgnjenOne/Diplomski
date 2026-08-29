import { AxiosError } from 'axios';

interface ErrorEnvelope {
  message?: string | string[];
}

/** Pulls a human message out of the API's standard error envelope. */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (error instanceof AxiosError) {
    const message = (error.response?.data as ErrorEnvelope | undefined)?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (typeof message === 'string') return message;
  }
  return fallback;
}
