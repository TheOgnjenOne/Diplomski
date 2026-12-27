import type { GuestStatus } from '@aph/types';

type BadgeTone = 'neutral' | 'signal' | 'success' | 'danger';

export const GUEST_STATUS_LABEL: Record<GuestStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  maybe: 'Maybe',
};

export const GUEST_STATUS_TONE: Record<GuestStatus, BadgeTone> = {
  pending: 'neutral',
  accepted: 'success',
  declined: 'danger',
  maybe: 'signal',
};
