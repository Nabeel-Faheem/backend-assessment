import { registerEnumType } from '@nestjs/graphql';

export enum InviteStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
}

registerEnumType(InviteStatus, {
  name: 'InviteStatus',
});

export function parseInviteStatus(value: string): InviteStatus {
  if (value === 'ACCEPTED') {
    return InviteStatus.ACCEPTED;
  }

  return InviteStatus.PENDING;
}
