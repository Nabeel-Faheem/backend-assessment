import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { GqlAuthGuard } from '../common/guards/gql-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateInviteInput } from './inputs/create-invite.input';
import { InviteTokenPayload } from './entities/invite-token-payload.entity';
import { Invite } from './entities/invite.entity';
import { InvitesService } from './invites.service';

@Resolver(() => Invite)
@UseGuards(GqlAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class InvitesResolver {
  constructor(private readonly invitesService: InvitesService) {}

  @Mutation(() => InviteTokenPayload)
  sendInvite(
    @Args('input') input: CreateInviteInput,
    @CurrentUser() currentUser: CurrentUser,
  ): Promise<InviteTokenPayload> {
    return this.invitesService.sendInvite(input, currentUser.id);
  }

  @Mutation(() => InviteTokenPayload)
  resendInvite(
    @Args('inviteId', { type: () => ID }) inviteId: string,
  ): Promise<InviteTokenPayload> {
    return this.invitesService.resendInvite(inviteId);
  }

  @Query(() => [Invite])
  invites(): Promise<Invite[]> {
    return this.invitesService.findAll();
  }
}
