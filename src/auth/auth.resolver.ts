import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GqlAuthGuard } from '../common/guards/gql-auth.guard';
import { User } from '../users/entities/user.entity';
import { LoginInput } from './inputs/login.input';
import { SignupInput } from './inputs/signup.input';
import { AuthPayload } from './entities/auth-payload.entity';
import { AuthService } from './auth.service';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthPayload)
  signup(@Args('input') input: SignupInput): Promise<AuthPayload> {
    return this.authService.signup(input);
  }

  @Mutation(() => AuthPayload)
  login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    return this.authService.login(input);
  }

  @UseGuards(GqlAuthGuard)
  @Query(() => User)
  me(@CurrentUser() currentUser: CurrentUser): Promise<User> {
    return this.authService.getMe(currentUser.id);
  }
}
