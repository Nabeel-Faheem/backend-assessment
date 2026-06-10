import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Invite as PrismaInvite } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import {
  InviteStatus,
  parseInviteStatus,
} from '../common/enums/invite-status.enum';
import { parseUserRole } from '../common/enums/user-role.enum';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInviteInput } from './inputs/create-invite.input';
import { InviteTokenPayload } from './entities/invite-token-payload.entity';
import { Invite } from './entities/invite.entity';

// The raw token is shown once for local testing; only its hash is stored.
function createInviteToken(): string {
  return randomBytes(32).toString('hex');
}

function hashInviteToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class InvitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async sendInvite(
    input: CreateInviteInput,
    adminId: string,
  ): Promise<InviteTokenPayload> {
    const email = input.email.toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new BadRequestException('A user with this email already exists.');
    }

    // Ensure the admin creating the invite actually exists
    const adminUser = await this.prisma.user.findUnique({
      where: { id: adminId },
    });

    if (!adminUser) {
      throw new NotFoundException('Admin user was not found.');
    }

    const token = createInviteToken();
    const invite = await this.prisma.invite.create({
      data: {
        email,
        tokenHash: hashInviteToken(token),
        role: input.role,
        status: InviteStatus.PENDING,
        expiresAt: this.createExpiryDate(),
        createdByAdminId: adminId,
      },
    });

    this.logInviteToken(email, token);

    return {
      token,
      invite: this.convertToInviteModel(invite),
    };
  }

  async resendInvite(inviteId: string): Promise<InviteTokenPayload> {
    const invite = await this.prisma.invite.findUnique({
      where: { id: inviteId },
    });

    if (!invite) {
      throw new NotFoundException('Invite was not found.');
    }

    if (invite.status === 'ACCEPTED') {
      throw new BadRequestException('Accepted invites cannot be resent.');
    }

    const token = createInviteToken();
    const updatedInvite = await this.prisma.invite.update({
      where: { id: inviteId },
      data: {
        tokenHash: hashInviteToken(token),
        expiresAt: this.createExpiryDate(),
        status: InviteStatus.PENDING,
      },
    });

    this.logInviteToken(updatedInvite.email, token);

    return {
      token,
      invite: this.convertToInviteModel(updatedInvite),
    };
  }

  async findAll(): Promise<Invite[]> {
    const invites = await this.prisma.invite.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return invites.map((invite) => this.convertToInviteModel(invite));
  }

  private createExpiryDate(): Date {
    const ttlHours = Number(
      this.configService.get<string>('INVITE_TTL_HOURS') ?? '2',
    );

    if (!Number.isFinite(ttlHours) || ttlHours <= 0) {
      throw new Error('INVITE_TTL_HOURS must be a positive number.');
    }

    return new Date(Date.now() + ttlHours * 60 * 60 * 1000);
  }

  private logInviteToken(email: string, token: string): void {
    // No mailer is required for the assessment, so logging keeps the flow testable.
    console.log(`Invite token for ${email}: ${token}`);
  }

  private convertToInviteModel(invite: PrismaInvite): Invite {
    return {
      id: invite.id,
      email: invite.email,
      role: parseUserRole(invite.role),
      status: parseInviteStatus(invite.status),
      expiresAt: invite.expiresAt,
      acceptedAt: invite.acceptedAt,
      createdAt: invite.createdAt,
      updatedAt: invite.updatedAt,
      createdByAdminId: invite.createdByAdminId,
    };
  }
}
