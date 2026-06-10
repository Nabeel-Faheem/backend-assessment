import type { Request } from 'express';
import type { CurrentUser } from './current-user.type';

export type AuthenticatedRequest = Request & {
  user?: CurrentUser;
};

export type GraphqlRequestContext = {
  req: AuthenticatedRequest;
};
