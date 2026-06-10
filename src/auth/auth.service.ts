import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  Invite as PrismaInvite,
  User as PrismaUser,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';
import { InviteStatus } from '../common/enums/invite-status.enum';
import { parseUserRole } from '../common/enums/user-role.enum';
import { PrismaService } from '../prisma/prisma.service';
import { convertToUserModel } from '../users/user.mapper';
import { LoginInput } from './inputs/login.input';
import { SignupInput } from './inputs/signup.input';
import { AuthPayload } from './entities/auth-payload.entity';
import type { JwtPayload } from './types/jwt-payload.type';

const passwordSaltRounds = 12;

// Keep invite tokens out of the database in their raw form.
function hashInviteToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function assertInviteCanBeUsed(
  invite: PrismaInvite | null,
  email: string,
): PrismaInvite {
  if (!invite || invite.status !== 'PENDING') {
    throw new BadRequestException(
      'Invite is invalid or has already been used.',
    );
  }

  if (invite.email.toLowerCase() !== email.toLowerCase()) {
    throw new BadRequestException(
      'Invite was issued for a different email address.',
    );
  }

  if (invite.expiresAt.getTime() <= Date.now()) {
    throw new BadRequestException(
      'Invite has expired. Please ask an admin to resend it.',
    );
  }

  return invite;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async signup(input: SignupInput): Promise<AuthPayload> {
    const email = input.email.toLowerCase();
    const tokenHash = hashInviteToken(input.inviteToken);

    const invite = await this.prisma.invite.findUnique({
      where: { tokenHash },
    });

    const usableInvite = assertInviteCanBeUsed(invite, email);
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new BadRequestException('A user with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(input.password, passwordSaltRounds);

    // Create the user and consume the invite together so the same invite cannot be reused.
    const user = await this.prisma.$transaction(async (transaction) => {
      const createdUser = await transaction.user.create({
        data: {
          email,
          passwordHash,
          role: usableInvite.role,
        },
      });

      await transaction.invite.update({
        where: { id: usableInvite.id },
        data: {
          status: InviteStatus.ACCEPTED,
          acceptedAt: new Date(),
        },
      });

      return createdUser;
    });

    return this.createAuthPayload(user);
  }

  async login(input: LoginInput): Promise<AuthPayload> {
    const email = input.email.toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const passwordMatches = await bcrypt.compare(
      input.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.createAuthPayload(user);
  }

  async getMe(userId: string): Promise<AuthPayload['user']> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });

    return convertToUserModel(user);
  }

  private async createAuthPayload(user: PrismaUser): Promise<AuthPayload> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: parseUserRole(user.role),
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: convertToUserModel(user),
    };
  }
}
