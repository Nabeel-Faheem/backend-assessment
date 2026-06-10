import { Field, ID, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { OffsetPaginationInput } from '../../common/inputs/offset-pagination.input';

@InputType()
export class TaskFilterInput extends OffsetPaginationInput {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsString()
  userId?: string;

  @Field(() => TaskStatus, { nullable: true })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
