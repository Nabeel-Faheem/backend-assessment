import { registerEnumType } from '@nestjs/graphql';

export enum TaskStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
}

registerEnumType(TaskStatus, {
  name: 'TaskStatus',
});

export function parseTaskStatus(value: string): TaskStatus {
  if (value === 'COMPLETED') {
    return TaskStatus.COMPLETED;
  }

  return TaskStatus.PENDING;
}
