# Task Invite API

A NestJS, GraphQL, TypeScript, Prisma, and SQLite API for invite-only task management.

The project uses GraphQL code-first because it keeps the API contract close to the TypeScript entity classes and still produces a committed `schema.gql` file for review.

## Tech Stack

- NestJS 11
- GraphQL code-first with Apollo driver
- Prisma 7 with SQLite for assessment/local development convenience
- JWT authentication
- Passport JWT strategy
- bcrypt password hashing
- class-validator input validation
- ESLint and Prettier

## Local Setup

Install dependencies:

```bash
npm install
```

Create your local environment file:

```bash
cp .env.example .env
```

Expected environment variables:

```env
PORT=3000
DATABASE_URL="file:./prisma/task-management.db"
JWT_SECRET="replace-me-with-a-long-random-value"
INVITE_TTL_HOURS=2
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="Admin123!"
```

> `PORT` is optional and defaults to `3000` if not provided.

> Note: this project uses SQLite only to keep the assessment setup lightweight and easy to run locally. For a production application, PostgreSQL or MySQL would be the more appropriate choice, along with database-level pagination.

> The repository intentionally does not include `prisma/task-management.db`. Prisma creates that SQLite file locally the first time it opens the database connection, and the database becomes usable after you apply migrations and run the seed.

For the simplest local startup flow, run:

```bash
npm run start:dev
```

That command generates Prisma Client, applies any pending committed migrations, seeds the admin user, and then starts the NestJS server in watch mode.

Because `start:dev` intentionally prepares the database before Nest boots, the first startup can take a few extra seconds compared with a plain NestJS app.

If you want to run the database setup steps manually, use:

```bash
npm run db:migrate
npm run db:seed
```

Or run the combined setup command without starting the server:

```bash
npm run db:setup
```

`db:seed` assumes the schema already exists. `db:setup` is the safer first-run command because it generates Prisma Client, applies the committed migrations, and then seeds the first admin user.

The seeded admin user is required for admin-only actions (sending invites, viewing invites, listing users).

Open the GraphQL explorer at:

```text
http://localhost:3000/graphql
```

The generated GraphQL schema is written to:

```text
schema.gql
```

## Useful Scripts

```bash
npm run start:dev
npm run build
npm run lint
npm run format:check
npm run db:generate
npm run db:migrate
npm run db:migrate:dev
npm run db:seed
npm run db:setup
npm run db:studio
```

## Authentication Flow

The first admin is created through `npm run db:seed`.

Admins can send invites through `sendInvite`. The API does not integrate with an email provider, so the invite token is printed with `console.log`. The mutation also returns the token to make local assessment testing straightforward.

Users can only sign up with a valid invite token. In this assessment setup, invites expire after 2 hours by default through `INVITE_TTL_HOURS`. Resending an invite creates a new token and resets the expiration date.

After signup or login, use the returned access token as:

```text
Authorization: Bearer <accessToken>
```

## Example GraphQL Operations

`login` and `signup` are public operations. The remaining examples require an `Authorization: Bearer <accessToken>` header from a successful `login` or `signup` mutation.

Login as the seeded admin:

```graphql
mutation Login($input: LoginInput!) {
  login(input: $input) {
    accessToken
    user {
      id
      email
      role
    }
  }
}
```

```json
{
  "input": {
    "email": "admin@example.com",
    "password": "Admin123!"
  }
}
```

Send an invite:

```graphql
mutation SendInvite($input: CreateInviteInput!) {
  sendInvite(input: $input) {
    token
    invite {
      id
      email
      status
      expiresAt
    }
  }
}
```

```json
{
  "input": {
    "email": "client@example.com",
    "role": "CLIENT"
  }
}
```

Sign up with an invite:

```graphql
mutation Signup($input: SignupInput!) {
  signup(input: $input) {
    accessToken
    user {
      id
      email
      role
    }
  }
}
```

```json
{
  "input": {
    "email": "client@example.com",
    "password": "Client123!",
    "inviteToken": "paste-token-here"
  }
}
```

Create a task:

```graphql
mutation CreateTask($input: CreateTaskInput!) {
  createTask(input: $input) {
    id
    title
    description
    status
    deletedAt
    user {
      id
      email
    }
  }
}
```

```json
{
  "input": {
    "title": "Review requirements",
    "description": "Read the assessment brief carefully"
  }
}
```

List tasks with required offset pagination and filters:

```graphql
query Tasks($filter: TaskFilterInput) {
  tasks(filter: $filter) {
    items {
      id
      title
      description
      status
      deletedAt
      user {
        id
        email
      }
    }
    pageInfo {
      offset
      limit
      total
      hasNextPage
    }
  }
}
```

```json
{
  "filter": {
    "offset": 0,
    "limit": 10,
    "status": "PENDING"
  }
}
```

List tasks with bonus cursor pagination:

```graphql
query TasksByCursor($filter: TaskCursorFilterInput) {
  tasksByCursor(filter: $filter) {
    items {
      id
      title
      description
      status
      deletedAt
      user {
        id
        email
      }
    }
    pageInfo {
      limit
      nextCursor
      hasNextPage
    }
  }
}
```

```json
{
  "filter": {
    "limit": 10,
    "status": "PENDING"
  }
}
```

## Access Rules

- Admins can invite users, resend pending invites, view invites, and list users.
- Admins can view their own tasks and every client's tasks.
- Admins can filter task listings by `userId` and `status`.
- Clients can create, view, update, delete, and filter only their own tasks.
- Clients cannot create tasks for another user.
- Accepted invites cannot be resent.

## Project Structure

```text
src
  auth
    JWT login, invite-only signup, current-user query
  common
    enums, guards, decorators, pagination entities, shared request types
  invites
    admin invite creation, resend flow, invite listing
  prisma
    Prisma service and module
  tasks
    task CRUD, offset pagination, cursor pagination, filters
  users
    public user GraphQL entity and admin user listing
```

## Design Notes

The code is organized by feature module so each business area has a clear owner. Resolvers stay thin and delegate business rules to services. This keeps the GraphQL layer focused on transport concerns while services handle permissions, validation decisions, and persistence flow.

The Prisma schema stores role and status values as strings because SQLite support is more predictable with this setup. The GraphQL boundary still exposes proper enums, and small mapper functions convert database records into typed API entities.

Authentication and authorization are separated. `GqlAuthGuard` validates the JWT and attaches the current user, while `RolesGuard` handles admin-only operations. This keeps role checks reusable instead of scattering token parsing across resolvers.

Offset pagination is implemented on `tasks` because it is explicitly required by the assessment. Cursor pagination is available through `tasksByCursor` as the bonus path.

The assessment prohibits Prisma built-in pagination methods, so both pagination paths are intentionally implemented in the service layer:

- Offset pagination avoids Prisma `skip` and `take`; it slices the filtered and ordered task set using the requested `offset` and `limit`.
- Cursor pagination avoids Prisma `cursor`, `skip`, and `take`; it finds the provided cursor id in the filtered and ordered task set, then returns the next slice.

This is not the production approach I would normally choose for large datasets; in a real system, database-level pagination would usually be more efficient and scalable. It is done this way here to follow the assessment instruction exactly while still keeping the behavior clear and testable.

Invite tokens are stored as SHA-256 hashes. The raw token is only returned and logged when an invite is created or resent, matching the "no mailer required" instruction while avoiding plain token storage.

## Design Patterns Used

- **Feature Module pattern**: the codebase is split by domain (`auth`, `invites`, `tasks`, `users`, `prisma`) so each module has a clear responsibility boundary.
- **Service Layer pattern**: resolvers stay thin and delegate business rules to services such as `AuthService`, `InvitesService`, and `TasksService`.
- **Dependency Injection**: Nest's DI container wires services, guards, Prisma, JWT, and config together, which keeps implementation details easy to swap and test.
- **Mapper / Assembler pattern**: functions like `convertToUserModel`, `convertToTaskModel`, and `convertToInviteModel` translate Prisma records into API-facing GraphQL entities.
- **Factory-style configuration**: `createPrismaClientOptions` centralizes Prisma client setup so adapter configuration lives in one place instead of being repeated.

## Exercise Answers

**Why GraphQL instead of REST?**

GraphQL code-first fits this assessment well because it gives a typed schema, a built-in interactive UI at `/graphql`, and avoids maintaining separate Swagger decorators. It also gives clients more control over selected fields, which can reduce over-fetching and under-fetching compared with many REST designs.

**How are invite-only signups enforced?**

Signup requires an invite token. The API hashes the provided token, checks that the invite exists, belongs to the same email, is pending, and has not expired, then creates the user and marks the invite as accepted in one transaction.

**How is task visibility handled?**

Task access is role-aware. Admins can read and manage all tasks. Clients are limited to tasks where `task.userId` matches their authenticated user id.

**Why keep both offset and cursor pagination?**

Offset pagination is the required listing behavior and is easier for page-based UIs. Cursor pagination is included as a bonus because it handles growing datasets better and avoids large offset scans in production-style systems.
