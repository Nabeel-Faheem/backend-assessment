import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createPrismaClientOptions } from '../src/prisma/prisma-client-options';

const prisma: PrismaClient = new PrismaClient(createPrismaClientOptions());
const passwordSaltRounds = 12;

function readRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required to seed the admin user.`);
  }

  return value;
}

async function seedAdminUser(): Promise<void> {
  const email = readRequiredEnv('ADMIN_EMAIL').toLowerCase();
  const password = readRequiredEnv('ADMIN_PASSWORD');
  const passwordHash = await bcrypt.hash(password, passwordSaltRounds);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: 'ADMIN',
    },
    create: {
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });

  console.log(`Seeded admin user: ${admin.email}`);
}

async function main(): Promise<void> {
  await seedAdminUser();
}

void main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
