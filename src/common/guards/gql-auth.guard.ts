import { ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import type { GraphqlRequestContext } from '../types/graphql-request-context.type';

@Injectable()
export class GqlAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext): Request {
    const gqlContext = GqlExecutionContext.create(context);

    // Passport still needs the underlying HTTP request, even when the route is GraphQL.
    return gqlContext.getContext<GraphqlRequestContext>().req;
  }
}
