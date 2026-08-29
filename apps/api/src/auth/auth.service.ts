import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import type { AuthResponse, UserProfile } from '@aph/types';
import { PASSWORD_HASHER, type PasswordHasher } from '../common/hashing/password-hasher';
import { UsersService } from '../users/users.service';
import { toUserProfile } from './mappers/user.mapper';
import type { RegisterDto } from './dto/register.dto';
import type { LoginDto } from './dto/login.dto';
import type { UpdateProfileDto } from './dto/update-profile.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import { EmailAlreadyRegisteredException } from './exceptions/email-already-registered.exception';
import { InvalidCredentialsException } from './exceptions/invalid-credentials.exception';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    if (await this.users.findByEmail(dto.email)) {
      throw new EmailAlreadyRegisteredException(dto.email);
    }
    const passwordHash = await this.hasher.hash(dto.password);
    const user = await this.users.create({
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
    });
    return this.buildResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !(await this.hasher.compare(dto.password, user.passwordHash))) {
      throw new InvalidCredentialsException();
    }
    await this.users.markLogin(user.id);
    return this.buildResponse(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserProfile> {
    const updated = await this.users.updateProfile(userId, dto.fullName ?? null);
    return toUserProfile(updated);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.users.getById(userId);
    if (!(await this.hasher.compare(dto.currentPassword, user.passwordHash))) {
      throw new InvalidCredentialsException();
    }
    const hash = await this.hasher.hash(dto.newPassword);
    await this.users.updatePassword(userId, hash);
  }

  private buildResponse(user: User): AuthResponse {
    const payload: JwtPayload = { sub: user.id, email: user.email };
    return { accessToken: this.jwt.sign(payload), user: toUserProfile(user) };
  }
}
