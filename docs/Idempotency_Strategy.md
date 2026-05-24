# Idempotency Strategy

## Goal

Clients may retry reservation creation after a network timeout. Retrying with the same idempotency key must not reserve stock twice.

## Client Contract

`POST /api/reservations` accepts an optional `idempotencyKey`. Clients should generate a unique key per intended reservation attempt and reuse it on retry.

## Database Enforcement

The `Reservation.idempotencyKey` field is unique when present. Before reserving stock, the service checks for an existing reservation with that key. If one exists, it returns that reservation.

## Transaction Behavior

The idempotency check and stock reservation happen in a single database transaction. If two identical idempotency requests race, the unique constraint prevents duplicate committed reservations. The service catches the unique violation and loads the existing reservation.

## Scope

Initial idempotency is scoped to reservation creation. Confirm and release are naturally idempotent from a user perspective only where safe:
- Releasing an already released reservation returns the released state.
- Confirming an already confirmed reservation returns the confirmed state.
- Confirming a released reservation returns HTTP 409.

## Optional Redis

Redis is not required for correctness. It may later be used for short-lived request deduplication, rate limiting, or protecting expensive paths, but PostgreSQL remains the source of truth.

