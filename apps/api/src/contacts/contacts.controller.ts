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
  Query,
  UseGuards,
} from '@nestjs/common';
import type { Contact, ContactSearchResult } from '@aph/types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/strategies/jwt.strategy';
import { ContactsService } from './contacts.service';
import { SendContactRequestDto } from './dto/send-contact-request.dto';
import { PatchContactDto } from './dto/patch-contact.dto';

@Controller('contacts')
@UseGuards(JwtAuthGuard)
export class ContactsController {
  constructor(private readonly contacts: ContactsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<Contact[]> {
    return this.contacts.list(user.id);
  }

  @Get('search')
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Query('q') q: string,
  ): Promise<ContactSearchResult[]> {
    return this.contacts.search(q ?? '', user.id);
  }

  @Post()
  sendRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendContactRequestDto,
  ): Promise<Contact> {
    return this.contacts.sendRequest(user.id, dto.email);
  }

  @Patch(':id')
  patch(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: PatchContactDto,
  ): Promise<Contact> {
    return this.contacts.patch(id, user.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string): Promise<void> {
    return this.contacts.remove(id, user.id);
  }
}
