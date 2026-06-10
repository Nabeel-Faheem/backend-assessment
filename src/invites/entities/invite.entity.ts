import { Field, GraphQLISODateTime, ID, ObjectType } from '@nestjs/graphql';
import { InviteStatus } from '../../common/enums/invite-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';

@ObjectType()
export class Invite {
  @Field(() => ID)
  id!: string;

  @Field()
  email!: string;

  @Field(() => UserRole)
  role!: UserRole;

  @Field(() => InviteStatus)
  status!: InviteStatus;

  @Field(() => GraphQLISODateTime)
  expiresAt!: Date;

  @Field(() => GraphQLISODateTime, { nullable: true })
  acceptedAt!: Date | null;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;

  @Field(() => GraphQLISODateTime)
  updatedAt!: Date;

  @Field(() => ID)
  createdByAdminId!: string;
}
