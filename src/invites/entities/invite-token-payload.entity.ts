import { Field, ObjectType } from '@nestjs/graphql';
import { Invite } from './invite.entity';

@ObjectType()
export class InviteTokenPayload {
  @Field()
  token!: string;

  @Field(() => Invite)
  invite!: Invite;
}
