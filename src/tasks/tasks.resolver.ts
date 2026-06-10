import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GqlAuthGuard } from '../common/guards/gql-auth.guard';
import { CreateTaskInput } from './inputs/create-task.input';
import { TaskCursorFilterInput } from './inputs/task-cursor-filter.input';
import { TaskFilterInput } from './inputs/task-filter.input';
import { UpdateTaskInput } from './inputs/update-task.input';
import { TaskCursorConnection } from './entities/task-cursor-connection.entity';
import { TaskConnection } from './entities/task-connection.entity';
import { Task } from './entities/task.entity';
import { TasksService } from './tasks.service';

@Resolver(() => Task)
@UseGuards(GqlAuthGuard)
export class TasksResolver {
  constructor(private readonly tasksService: TasksService) {}

  @Mutation(() => Task)
  createTask(
    @Args('input') input: CreateTaskInput,
    @CurrentUser() currentUser: CurrentUser,
  ): Promise<Task> {
    return this.tasksService.create(input, currentUser);
  }

  @Mutation(() => Task)
  updateTask(
    @Args('input') input: UpdateTaskInput,
    @CurrentUser() currentUser: CurrentUser,
  ): Promise<Task> {
    return this.tasksService.update(input, currentUser);
  }

  @Mutation(() => Task)
  deleteTask(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() currentUser: CurrentUser,
  ): Promise<Task> {
    return this.tasksService.delete(id, currentUser);
  }

  @Query(() => Task)
  task(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() currentUser: CurrentUser,
  ): Promise<Task> {
    return this.tasksService.findOne(id, currentUser);
  }

  @Query(() => TaskConnection)
  tasks(
    @CurrentUser() currentUser: CurrentUser,
    @Args('filter', { nullable: true }) filter?: TaskFilterInput,
  ): Promise<TaskConnection> {
    return this.tasksService.findMany(currentUser, filter);
  }

  @Query(() => TaskCursorConnection)
  tasksByCursor(
    @CurrentUser() currentUser: CurrentUser,
    @Args('filter', { nullable: true }) filter?: TaskCursorFilterInput,
  ): Promise<TaskCursorConnection> {
    return this.tasksService.findManyByCursor(currentUser, filter);
  }
}
