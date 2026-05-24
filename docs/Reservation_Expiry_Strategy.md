# Reservation Expiry Strategy

## Reservation TTL

New reservations receive an `expiresAt` timestamp based on `RESERVATION_TTL_SECONDS`, defaulting to 15 minutes.

## Expiry Semantics

A pending reservation is valid only while `expiresAt > now()`. Once expired, it cannot be confirmed. Expired pending reservations should become `released`, and their quantity should be subtracted from the inventory row's `reserved` count.

## Cleanup Mechanisms

The system uses two complementary cleanup paths:

1. Opportunistic cleanup during reservation reads and state transitions.
2. Scheduled cleanup through a protected cron endpoint.

This keeps user-facing paths correct even if the scheduler is delayed.

## Safe Release

Release uses a transaction:

1. Lock or conditionally update the reservation from `pending` to `released`.
2. Decrement `Inventory.reserved` by the reservation quantity.

Only reservations that transition from `pending` to `released` decrement stock. This makes repeated cleanup safe.

## Confirm After Expiry

Confirming an expired pending reservation returns HTTP 410. The service should release the expired reservation as part of handling this case when possible.

