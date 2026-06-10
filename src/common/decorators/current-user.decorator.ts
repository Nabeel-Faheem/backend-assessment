import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { GraphqlRequestContext } from '../types/graphql-request-context.type';
import type { CurrentUser as CurrentUserPayload } from '../types/current-user.type';

export type CurrentUser = CurrentUserPayload;

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUserPayload => {
    const gqlContext = GqlExecutionContext.create(context);
    const request = gqlContext.getContext<GraphqlRequestContext>().req;

    if (!request.user) {
      throw new UnauthorizedException('Authentication is required.');
    }

    return request.user;
  },
);
