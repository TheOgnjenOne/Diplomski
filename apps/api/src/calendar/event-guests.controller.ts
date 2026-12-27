import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { EventGuest, EventSentInvitation, Invitation } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { EventGuestsService } from './event-guests.service';
import { toEventGuestDto, toEventSentInvitationDto, toInvitationDto } from './mappers/event-guest.mapper';
import { InviteGuestDto } from './dto/invite-guest.dto';
import { RespondInvitationDto } from './dto/respond-invitation.dto';

@Controller('calendar')
@UseGuards(JwtAuthGuard)
export class EventGuestsController {
  constructor(private readonly guests: EventGuestsService) {}

  @Get('events/:eventId/guests')
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('eventId') eventId: string,
  ): Promise<EventGuest[]> {
    return (await this.guests.listGuests(eventId, user.id)).map(toEventGuestDto);
  }

  @Post('events/:eventId/guests')
  async invite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('eventId') eventId: string,
    @Body() dto: InviteGuestDto,
  ): Promise<EventGuest> {
    return toEventGuestDto(await this.guests.invite(eventId, user.id, dto.email));
  }

  @Delete('events/:eventId/guests/:guestId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('eventId') eventId: string,
    @Param('guestId') guestId: string,
  ): Promise<void> {
    await this.guests.removeGuest(eventId, user.id, guestId);
  }

  @Get('invitations')
  async invitations(@CurrentUser() user: AuthenticatedUser): Promise<Invitation[]> {
    return (await this.guests.listInvitations(user.id)).map(toInvitationDto);
  }

  @Get('invitations/sent')
  async sentInvitations(@CurrentUser() user: AuthenticatedUser): Promise<EventSentInvitation[]> {
    return (await this.guests.listSentInvitations(user.id)).map(toEventSentInvitationDto);
  }

  @Patch('invitations/:id')
  async respond(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: RespondInvitationDto,
  ): Promise<Invitation> {
    return toInvitationDto(await this.guests.respond(id, user.id, dto.status));
  }
}
