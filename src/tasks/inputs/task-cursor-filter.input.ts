import { Field, ID, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsOptional, IsString, Max, Min } from 'class-validator';
import { TaskStatus } from '../../common/enums/task-status.enum';

@InputType()
export class TaskCursorFilterInput {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsString()
  cursor?: string;

  @Field(() => Int, { defaultValue: 10 })
  @Min(1)
  @Max(50)
  limit = 10;

  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsString()
  userId?: string;

  @Field(() => TaskStatus, { nullable: true })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
