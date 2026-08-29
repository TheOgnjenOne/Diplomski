import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { CONTACT_STATUSES } from '@aph/types';

/** Either respond to a pending request OR toggle calendar sharing — not both. */
export class PatchContactDto {
  @IsOptional()
  @IsIn(['accepted', 'declined'], { message: 'Status must be "accepted" or "declined".' })
  status?: 'accepted' | 'declined';

  @IsOptional()
  @IsBoolean()
  sharedCalendar?: boolean;
}
