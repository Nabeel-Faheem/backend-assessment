import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { TaskStatus } from '../common/enums/task-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import type { CurrentUser } from '../common/types/current-user.type';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskInput } from './inputs/create-task.input';
import { TaskCursorFilterInput } from './inputs/task-cursor-filter.input';
import { TaskFilterInput } from './inputs/task-filter.input';
import { UpdateTaskInput } from './inputs/update-task.input';
import { TaskCursorConnection } from './entities/task-cursor-connection.entity';
import { TaskConnection } from './entities/task-connection.entity';
import { Task } from './entities/task.entity';
import { convertToTaskModel } from './task.mapper';

const defaultTaskFilter = {
  offset: 0,
  limit: 10,
};

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    input: CreateTaskInput,
    currentUser: CurrentUser,
  ): Promise<Task> {
    const targetUserId = this.resolveTargetUserId(input.userId, currentUser);

    await this.checkUserExists(targetUserId);

    const task = await this.prisma.task.create({
      data: {
        title: input.title,
        description: input.description,
        status: TaskStatus.PENDING,
        userId: targetUserId,
      },
      include: { user: true },
    });

    return convertToTaskModel(task);
  }

  async update(
    input: UpdateTaskInput,
    currentUser: CurrentUser,
  ): Promise<Task> {
    await this.getAccessibleTask(input.id, currentUser);

    const task = await this.prisma.task.update({
      where: { id: input.id },
      data: {
        title: input.title,
        description: input.description,
        status: input.status,
      },
      include: { user: true },
    });

    return convertToTaskModel(task);
  }

  async delete(id: string, currentUser: CurrentUser): Promise<Task> {
    await this.getAccessibleTask(id, currentUser);

    // Keep the task for audit/history while hiding it from normal reads.
    const task = await this.prisma.task.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
      include: { user: true },
    });

    return convertToTaskModel(task);
  }

  async findOne(id: string, currentUser: CurrentUser): Promise<Task> {
    const task = await this.getAccessibleTask(id, currentUser);

    return convertToTaskModel(task);
  }

  async findMany(
    currentUser: CurrentUser,
    filter?: TaskFilterInput,
  ): Promise<TaskConnection> {
    const normalizedFilter = {
      offset: filter?.offset ?? defaultTaskFilter.offset,
      limit: filter?.limit ?? defaultTaskFilter.limit,
      userId: filter?.userId,
      status: filter?.status,
    };
    const where = this.createTaskWhere(
      currentUser,
      normalizedFilter.userId,
      normalizedFilter.status,
    );

    // Assessment constraint: avoid Prisma skip/take, so pagination is applied after filtering.
    // Raw SQL would also be a reasonable option here, but left it out because the assessment
    // specifically to avoid prisma pagination
    const allMatchingTasks = await this.prisma.task.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });
    const tasks = allMatchingTasks.slice(
      normalizedFilter.offset,
      normalizedFilter.offset + normalizedFilter.limit,
    );
    const total = allMatchingTasks.length;

    return {
      items: tasks.map(convertToTaskModel),
      pageInfo: {
        offset: normalizedFilter.offset,
        limit: normalizedFilter.limit,
        total,
        hasNextPage: normalizedFilter.offset + normalizedFilter.limit < total,
      },
    };
  }

  async findManyByCursor(
    currentUser: CurrentUser,
    filter?: TaskCursorFilterInput,
  ): Promise<TaskCursorConnection> {
    const limit = filter?.limit ?? defaultTaskFilter.limit;
    const where = this.createTaskWhere(
      currentUser,
      filter?.userId,
      filter?.status,
    );
    // Assessment constraint: avoid Prisma cursor/skip/take, so cursor slicing is handled here.
    // Raw SQL would also be a reasonable option here, but left it out because the assessment
    // specifically to avoid prisma pagination
    const allMatchingTasks = await this.prisma.task.findMany({
      where,
      orderBy: { id: 'asc' },
      include: { user: true },
    });
    const cursorIndex = filter?.cursor
      ? allMatchingTasks.findIndex((task) => task.id === filter.cursor)
      : -1;
    const startIndex = cursorIndex >= 0 ? cursorIndex + 1 : 0;
    const tasks = allMatchingTasks.slice(startIndex, startIndex + limit + 1);
    const visibleTasks = tasks.slice(0, limit);
    const lastTask = visibleTasks.at(-1);

    return {
      items: visibleTasks.map(convertToTaskModel),
      pageInfo: {
        limit,
        nextCursor: tasks.length > limit && lastTask ? lastTask.id : null,
        hasNextPage: tasks.length > limit,
      },
    };
  }

  private resolveTargetUserId(
    inputUserId: string | undefined,
    currentUser: CurrentUser,
  ): string {
    if (currentUser.role === UserRole.ADMIN) {
      return inputUserId ?? currentUser.id;
    }

    if (inputUserId && inputUserId !== currentUser.id) {
      throw new ForbiddenException(
        'Clients can only create tasks for themselves.',
      );
    }

    return currentUser.id;
  }

  private createTaskWhere(
    currentUser: CurrentUser,
    userId: string | undefined,
    status: TaskStatus | undefined,
  ): Prisma.TaskWhereInput {
    // Keep task visibility rules in one place so list queries cannot drift apart.
    if (
      currentUser.role !== UserRole.ADMIN &&
      userId &&
      userId !== currentUser.id
    ) {
      throw new ForbiddenException('Clients can only filter their own tasks.');
    }

    if (currentUser.role === UserRole.ADMIN) {
      return {
        deletedAt: null,
        userId,
        status,
      };
    }

    return {
      deletedAt: null,
      userId: currentUser.id,
      user: {
        role: UserRole.CLIENT,
      },
      status,
    };
  }

  private async checkUserExists(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User was not found.');
    }
  }

  private async getAccessibleTask(id: string, currentUser: CurrentUser) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!task || task.deletedAt) {
      throw new NotFoundException('Task was not found.');
    }

    if (currentUser.role === UserRole.ADMIN) {
      return task;
    }

    // Clients stay pinned to their own client-owned tasks, even if someone knows another task id.
    if (
      task.userId !== currentUser.id ||
      task.user.role !== String(UserRole.CLIENT)
    ) {
      throw new ForbiddenException('You do not have access to this task.');
    }

    return task;
  }
}
