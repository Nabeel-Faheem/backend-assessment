import { registerEnumType } from '@nestjs/graphql';

export enum UserRole {
  ADMIN = 'ADMIN',
  CLIENT = 'CLIENT',
}

registerEnumType(UserRole, {
  name: 'UserRole',
});

export function parseUserRole(value: string): UserRole {
  if (value === 'ADMIN') {
    return UserRole.ADMIN;
  }

  return UserRole.CLIENT;
}
