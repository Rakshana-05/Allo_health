# Inventory Reservation Platform

Production-grade inventory reservation system built with Next.js App Router, TypeScript, Prisma, PostgreSQL, Tailwind, and shadcn/ui.

## Current Phase

The repository is being built ticket by ticket. The first deliverables are architecture documents, implementation tickets, and project structure. Implementation begins only after the plan and skeleton are in place.

## Core Guarantee

If one unit remains and two reservation requests arrive simultaneously, exactly one request succeeds and the other receives HTTP 409. This guarantee is enforced in PostgreSQL, not in frontend state or process memory.

## Planned Stack

- Next.js App Router
- React
- TypeScript
- Tailwind
- shadcn/ui
- Prisma
- PostgreSQL through Supabase or Neon
- Zod
- Optional Upstash Redis for future idempotency or rate limiting

## Documentation

- [System Architecture](docs/System_Architecture.md)
- [Database Design](docs/Database_Design.md)
- [Concurrency Strategy](docs/Concurrency_Strategy.md)
- [API Contract](docs/API_Contract.md)
- [Frontend Architecture](docs/Frontend_Architecture.md)
- [Deployment Strategy](docs/Deployment_Strategy.md)
- [Reservation Expiry Strategy](docs/Reservation_Expiry_Strategy.md)
- [Idempotency Strategy](docs/Idempotency_Strategy.md)
- [Tickets](docs/Tickets.md)
- [Testing Strategy](docs/Testing_Strategy.md)

## Planned Structure

```text
app/
  api/
  products/
  reservations/
components/
  products/
  reservations/
  ui/
hooks/
lib/
  api/
  db/
  services/
  validators/
prisma/
docs/
types/
tests/
```

## Local Development

Local development:

```text
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run typecheck
npm run lint
npm run dev
```

Database setup will use Prisma migrations against a PostgreSQL database.

## Critical Verification

With the app server running against a seeded test database:

```text
npm run test:concurrency
npm run test:api
```
