import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CursorPageInfo {
  @Field(() => Int)
  limit!: number;

  @Field(() => String, { nullable: true })
  nextCursor!: string | null;

  @Field()
  hasNextPage!: boolean;
}
