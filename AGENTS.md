# AGENTS.md

## Project Mission

Build a production-grade inventory reservation platform where database-level correctness is more important than UI convenience. The system must never oversell inventory under concurrent requests.

## Engineering Rules

- Prefer explicit, small service functions over large route handlers.
- Validate all external input with Zod.
- Keep PostgreSQL as the source of truth.
- Do not trust frontend inventory values for reservation decisions.
- Do not implement reservation correctness with in-memory locks or process-local mutexes.
- Do not use naive read-then-write stock checks.
- Use transactions for reservation creation, confirmation, release, and expiry cleanup.
- Keep TypeScript strict.
- Avoid placeholder TODOs and pseudo-code in committed implementation.

## Concurrency Rule

The reservation create path must use one of:
- atomic conditional inventory update
- `SELECT ... FOR UPDATE`
- serializable transaction with retry handling

The preferred approach is atomic conditional update:

```sql
UPDATE "Inventory"
SET "reserved" = "reserved" + $quantity
WHERE "id" = $inventoryId
  AND ("onHand" - "reserved") >= $quantity
RETURNING *;
```

## Ticket Workflow

Work one ticket at a time. After each ticket, report:
- what changed
- files affected
- how to test
- edge cases handled

## Folder Responsibilities

- `app/`: Next.js App Router pages and route handlers.
- `components/`: UI components only.
- `hooks/`: Client-side React hooks.
- `lib/db/`: Database client and helpers.
- `lib/services/`: Business logic and transaction orchestration.
- `lib/validators/`: Zod schemas.
- `prisma/`: Prisma schema, migrations, and seed scripts.
- `types/`: Shared app-level TypeScript types.
- `docs/`: Architecture and planning artifacts.

