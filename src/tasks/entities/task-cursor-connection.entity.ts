import { Field, ObjectType } from '@nestjs/graphql';
import { CursorPageInfo } from '../../common/entities/cursor-page-info.entity';
import { Task } from './task.entity';

@ObjectType()
export class TaskCursorConnection {
  @Field(() => [Task])
  items!: Task[];

  @Field(() => CursorPageInfo)
  pageInfo!: CursorPageInfo;
}
