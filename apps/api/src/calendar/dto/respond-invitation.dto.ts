import { IsIn } from 'class-validator';
import { GUEST_RESPONSES, type GuestResponse } from '@aph/types';

export class RespondInvitationDto {
  @IsIn(GUEST_RESPONSES, { message: 'Response must be "accepted", "declined", or "maybe".' })
  status!: GuestResponse;
}
