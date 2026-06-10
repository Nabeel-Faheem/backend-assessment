import { Field, InputType, Int } from '@nestjs/graphql';
import { Max, Min } from 'class-validator';

@InputType()
export class OffsetPaginationInput {
  @Field(() => Int, { defaultValue: 0 })
  @Min(0)
  offset = 0;

  @Field(() => Int, { defaultValue: 10 })
  @Min(1)
  @Max(50)
  limit = 10;
}
