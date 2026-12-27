import { IsEmail, MaxLength } from 'class-validator';

export class InviteTaskGuestDto {
  @IsEmail({}, { message: 'Invalid email format.' })
  @MaxLength(255)
  email!: string;
}
