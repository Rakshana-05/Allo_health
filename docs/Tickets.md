# Implementation Tickets

## T0001 - Initialize Next.js, TypeScript, Tailwind, and Tooling

Goal: Create the application baseline with strict TypeScript, App Router, Tailwind, ESLint, and package scripts.

Files affected:
- `package.json`
- `tsconfig.json`
- `next.config.mjs`
- `postcss.config.mjs`
- `tailwind.config.ts`
- `app/layout.tsx`
- `app/page.tsx`
- `app/globals.css`

Acceptance criteria:
- `npm run lint` is defined.
- `npm run typecheck` is defined.
- The app renders a basic entry page.
- TypeScript strict mode is enabled.

Manual testing steps:
- Run `npm install`.
- Run `npm run typecheck`.
- Run `npm run lint`.
- Run `npm run dev` and open `/`.

Risks:
- Dependency versions must remain compatible with the installed Next.js major version.

Dependencies:
- None.

## T0002 - Add Prisma Schema and Database Client

Goal: Define Product, Warehouse, Inventory, and Reservation models.

Files affected:
- `prisma/schema.prisma`
- `lib/db/prisma.ts`
- `.env.example`

Acceptance criteria:
- Schema includes constraints and indexes needed for correctness.
- Prisma client is reused safely in development.
- Environment variables are documented.

Manual testing steps:
- Set `DATABASE_URL`.
- Run `npx prisma validate`.
- Run `npx prisma migrate dev`.

Risks:
- Hosted PostgreSQL connection pooling can require separate direct and pooled URLs.

Dependencies:
- T0001.

## T0003 - Seed Development Data

Goal: Add repeatable seed data for local testing.

Files affected:
- `prisma/seed.ts`
- `package.json`

Acceptance criteria:
- Seed creates products, warehouses, and inventory.
- Seed is idempotent.
- Includes at least one inventory row with quantity `1` for concurrency testing.

Manual testing steps:
- Run `npx prisma db seed`.
- Verify records in Prisma Studio or SQL.

Risks:
- Seed data must not hide real migration issues.

Dependencies:
- T0002.

## T0004 - Add Shared Validation and Error Utilities

Goal: Create Zod schemas and consistent API error responses.

Files affected:
- `lib/validators/reservations.ts`
- `lib/validators/common.ts`
- `lib/api/errors.ts`
- `types/api.ts`

Acceptance criteria:
- Invalid input returns HTTP 400.
- Domain errors have stable machine-readable codes.
- Route handlers can share parsing and response helpers.

Manual testing steps:
- Exercise an API route with malformed JSON once routes exist.

Risks:
- Overly generic errors make frontend handling weak.

Dependencies:
- T0001.

## T0005 - Product and Warehouse Read APIs

Goal: Implement `GET /api/products` and `GET /api/warehouses`.

Files affected:
- `app/api/products/route.ts`
- `app/api/warehouses/route.ts`
- `lib/services/products.ts`
- `lib/services/warehouses.ts`

Acceptance criteria:
- Products include inventory availability summaries.
- Warehouses return stable IDs, codes, and names.
- No frontend stock value is trusted for mutations.

Manual testing steps:
- Call `GET /api/products`.
- Call `GET /api/warehouses`.

Risks:
- Availability computation must stay consistent with inventory invariant.

Dependencies:
- T0002, T0004.

## T0006 - Concurrency-Safe Reservation Creation

Goal: Implement `POST /api/reservations` with atomic stock reservation.

Files affected:
- `app/api/reservations/route.ts`
- `lib/services/reservations.ts`
- `lib/services/idempotency.ts`
- `lib/validators/reservations.ts`

Acceptance criteria:
- Atomic conditional update prevents overselling.
- Insufficient stock returns HTTP 409.
- Invalid product or warehouse returns HTTP 404.
- Idempotency key does not double-reserve.
- Reservation receives a valid expiry timestamp.

Manual testing steps:
- Reserve available stock.
- Attempt to reserve more than available stock.
- Fire two simultaneous requests for a single remaining unit and verify one `201`, one `409`.

Risks:
- Prisma abstractions cannot express conditional update returning cleanly; raw SQL may be needed.

Dependencies:
- T0002, T0004, T0005.

## T0007 - Confirm Reservation API

Goal: Implement `POST /api/reservations/:id/confirm`.

Files affected:
- `app/api/reservations/[id]/confirm/route.ts`
- `lib/services/reservations.ts`

Acceptance criteria:
- Pending non-expired reservation becomes confirmed.
- Expired reservation returns HTTP 410 and is released.
- Missing reservation returns HTTP 404.

Manual testing steps:
- Confirm a fresh reservation.
- Wait for expiry and try to confirm.

Risks:
- Confirm path must not release confirmed reservations.

Dependencies:
- T0006.

## T0008 - Release Reservation API

Goal: Implement `POST /api/reservations/:id/release`.

Files affected:
- `app/api/reservations/[id]/release/route.ts`
- `lib/services/reservations.ts`

Acceptance criteria:
- Pending reservation becomes released.
- Inventory reserved count decreases exactly once.
- Confirmed reservation cannot be released through this endpoint.

Manual testing steps:
- Create then release a reservation.
- Retry release and verify it is idempotent.
- Try releasing a confirmed reservation and verify HTTP 409.

Risks:
- Double release could corrupt reserved stock if not guarded by status.

Dependencies:
- T0006.

## T0009 - Expiry Cleanup

Goal: Implement scheduled and opportunistic cleanup for expired reservations.

Files affected:
- `app/api/jobs/release-expired-reservations/route.ts`
- `lib/services/expiry.ts`

Acceptance criteria:
- Protected job releases expired pending reservations.
- Cleanup is idempotent.
- Cleanup reports count released.

Manual testing steps:
- Create a short-lived reservation.
- Wait for expiry.
- Run cleanup endpoint with secret.
- Verify reservation released and inventory available increases.

Risks:
- Batch cleanup must avoid long locks on large tables.

Dependencies:
- T0006, T0008.

## T0010 - Product Listing UI

Goal: Build product listing with availability and reservation start flow.

Files affected:
- `app/products/page.tsx`
- `components/products/*`
- `hooks/usePolling.ts`
- `lib/api/client.ts`

Acceptance criteria:
- Products and availability render.
- Reservation button handles loading, success, and 409.
- Client refreshes after mutations.

Manual testing steps:
- Open `/products`.
- Create a reservation.
- Confirm insufficient stock message.

Risks:
- UI must not imply success before server confirmation.

Dependencies:
- T0005, T0006.

## T0011 - Reservation Checkout UI

Goal: Build reservation detail and checkout flow with countdown.

Files affected:
- `app/reservations/[id]/page.tsx`
- `components/reservations/*`
- `hooks/useCountdown.ts`

Acceptance criteria:
- Countdown updates live.
- Confirm and release buttons disable during request.
- Expired reservations show clear state.
- State refreshes after confirm or release.

Manual testing steps:
- Create reservation and open checkout page.
- Confirm before expiry.
- Create another and let it expire.
- Verify confirm-after-expiry displays the expired state.

Risks:
- Client timer is display-only; server remains authoritative.

Dependencies:
- T0007, T0008.

## T0012 - Concurrency and API Tests

Goal: Add tests and scripts for critical API behavior.

Files affected:
- `tests/api/*`
- `tests/concurrency/*`
- `package.json`
- `docs/Testing_Strategy.md`

Acceptance criteria:
- Includes simultaneous reservation test.
- Includes expiry test.
- Includes confirm-after-expiry test.
- Documents manual QA checklist.

Manual testing steps:
- Run test suite against a test database.
- Run concurrency script repeatedly.

Risks:
- Tests need isolated database state to avoid flakes.

Dependencies:
- T0006, T0007, T0008, T0009.
