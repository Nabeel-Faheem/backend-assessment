import { Field, ObjectType } from '@nestjs/graphql';
import { PageInfo } from '../../common/entities/page-info.entity';
import { Task } from './task.entity';

@ObjectType()
export class TaskConnection {
  @Field(() => [Task])
  items!: Task[];

  @Field(() => PageInfo)
  pageInfo!: PageInfo;
}
