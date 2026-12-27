import { IsEmail } from 'class-validator';

export class SendContactRequestDto {
  @IsEmail({}, { message: 'A valid email is required.' })
  email!: string;
}
