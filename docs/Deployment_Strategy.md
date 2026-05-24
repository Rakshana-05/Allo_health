# Deployment Strategy

## Target Platform

Recommended deployment:
- Vercel for Next.js.
- Supabase or Neon for hosted PostgreSQL.
- Optional Upstash Redis for future distributed idempotency or rate limiting.

## Environment Variables

Required:

```text
DATABASE_URL=
DIRECT_URL=
RESERVATION_TTL_SECONDS=900
EXPIRY_JOB_SECRET=
```

`DATABASE_URL` is used by Prisma Client. `DIRECT_URL` is used by migrations when the provider requires a direct database connection.

## Migrations

Prisma migrations are applied during release workflow:

```text
prisma migrate deploy
```

Migrations must not run during request handling.

## Seeding

Seed data is intended for local development and preview environments only. Production seeding should be explicit and auditable.

## Cron

Reservation expiry cleanup can run through:
- Vercel Cron invoking a protected route.
- Supabase scheduled jobs.
- External scheduler calling a protected endpoint.

The cleanup endpoint must require a secret and must be idempotent.

## Observability

Production should log:
- reservation attempts
- 409 insufficient stock responses
- expiry cleanup counts
- confirm-after-expiry attempts
- transaction failures

Future additions can include OpenTelemetry traces and database-level metrics.

