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
import type { TaskGuest, TaskInvitation, TaskSentInvitation } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { TaskGuestsService } from './task-guests.service';
import { toTaskGuestDto, toTaskInvitationDto, toTaskSentInvitationDto } from './mappers/task-guest.mapper';
import { InviteTaskGuestDto } from './dto/invite-task-guest.dto';
import { RespondInvitationDto } from '../calendar/dto/respond-invitation.dto';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TaskGuestsController {
  constructor(private readonly guests: TaskGuestsService) {}

  @Get(':taskId/guests')
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
  ): Promise<TaskGuest[]> {
    return (await this.guests.listGuests(taskId, user.id)).map(toTaskGuestDto);
  }

  @Post(':taskId/guests')
  async invite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Body() dto: InviteTaskGuestDto,
  ): Promise<TaskGuest> {
    return toTaskGuestDto(await this.guests.invite(taskId, user.id, dto.email));
  }

  @Delete(':taskId/guests/:guestId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('taskId') taskId: string,
    @Param('guestId') guestId: string,
  ): Promise<void> {
    await this.guests.removeGuest(taskId, user.id, guestId);
  }

  @Get('task-invitations/me')
  async invitations(@CurrentUser() user: AuthenticatedUser): Promise<TaskInvitation[]> {
    return (await this.guests.listInvitations(user.id)).map(toTaskInvitationDto);
  }

  @Get('task-invitations/sent')
  async sentInvitations(@CurrentUser() user: AuthenticatedUser): Promise<TaskSentInvitation[]> {
    return (await this.guests.listSentInvitations(user.id)).map(toTaskSentInvitationDto);
  }

  @Patch('task-invitations/:id')
  async respond(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: RespondInvitationDto,
  ): Promise<TaskInvitation> {
    return toTaskInvitationDto(await this.guests.respond(id, user.id, dto.status));
  }
}
