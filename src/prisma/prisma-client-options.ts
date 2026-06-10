import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';

type PrismaClientOptions = ConstructorParameters<typeof PrismaClient>[0];

function readDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to connect Prisma Client.');
  }

  return databaseUrl;
}

export function createPrismaClientOptions(): PrismaClientOptions {
  return {
    adapter: new PrismaBetterSqlite3({
      url: readDatabaseUrl(),
    }),
  };
}
