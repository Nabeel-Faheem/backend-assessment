import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { parseUserRole } from '../common/enums/user-role.enum';
import type { CurrentUser } from '../common/types/current-user.type';
import type { JwtPayload } from './types/jwt-payload.type';

function readJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>('JWT_SECRET');

  if (!secret) {
    throw new Error('JWT_SECRET is required to validate access tokens.');
  }

  return secret;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: readJwtSecret(configService),
    });
  }

  validate(payload: JwtPayload): CurrentUser {
    return {
      id: payload.sub,
      email: payload.email,
      role: parseUserRole(payload.role),
    };
  }
}
