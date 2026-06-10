import { Field, InputType } from '@nestjs/graphql';
import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '../../common/enums/user-role.enum';

@InputType()
export class CreateInviteInput {
  @Field()
  @IsEmail()
  email!: string;

  @Field(() => UserRole, { defaultValue: UserRole.CLIENT })
  @IsEnum(UserRole)
  @IsOptional()
  role: UserRole = UserRole.CLIENT;
}
