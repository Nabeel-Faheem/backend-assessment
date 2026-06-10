import { parseTaskStatus } from '../common/enums/task-status.enum';
import { convertToUserModel, type UserModelSource } from '../users/user.mapper';
import { Task } from './entities/task.entity';

export type TaskModelSource = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  userId: string;
  user: UserModelSource;
};

export function convertToTaskModel(task: TaskModelSource): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: parseTaskStatus(task.status),
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    deletedAt: task.deletedAt,
    userId: task.userId,
    user: convertToUserModel(task.user),
  };
}
