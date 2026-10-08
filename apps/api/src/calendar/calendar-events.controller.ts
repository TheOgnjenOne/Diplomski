import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { CalendarEvent, FreeBusyResponse } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { CalendarEventsService } from './calendar-events.service';
import { toCalendarEventDto } from './mappers/calendar-event.mapper';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';
import { FreeBusyQueryDto } from './dto/free-busy-query.dto';

@Controller('calendar/events')
@UseGuards(JwtAuthGuard)
export class CalendarEventsController {
  constructor(private readonly events: CalendarEventsService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser): Promise<CalendarEvent[]> {
    return (await this.events.list(user.id)).map((event) => toCalendarEventDto(event, user.id));
  }

  // Declared before ':id' so the literal paths aren't captured as an event id.
  @Get('free-busy')
  freeBusy(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FreeBusyQueryDto,
  ): Promise<FreeBusyResponse> {
    return this.events.freeBusy(user.id, query.email, query.date, query.endDate);
  }

  @Get('contact/:userId')
  async contactEvents(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') targetUserId: string,
  ): Promise<CalendarEvent[]> {
    return (await this.events.listContactEvents(user.id, targetUserId)).map((e) =>
      toCalendarEventDto(e, user.id),
    );
  }

  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<CalendarEvent> {
    return toCalendarEventDto(await this.events.viewableOrThrow(id, user.id), user.id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCalendarEventDto,
  ): Promise<CalendarEvent> {
    return toCalendarEventDto(await this.events.create(user.id, dto), user.id);
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCalendarEventDto,
  ): Promise<CalendarEvent> {
    return toCalendarEventDto(await this.events.update(id, user.id, dto), user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.events.remove(id, user.id);
  }
}
