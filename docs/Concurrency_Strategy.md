# Concurrency Strategy

## Required Guarantee

If only one unit is available and two reservation requests arrive simultaneously, exactly one request must create a reservation and the other must return HTTP 409.

## Chosen Approach

The reservation creation path uses an atomic conditional update inside a PostgreSQL transaction:

```sql
UPDATE "Inventory"
SET "reserved" = "reserved" + $quantity
WHERE "id" = $inventoryId
  AND ("onHand" - "reserved") >= $quantity
RETURNING *;
```

If the update returns one row, the request owns the reserved stock and can create the reservation in the same transaction. If it returns zero rows, there was insufficient available stock at the exact moment PostgreSQL evaluated the row update, and the API returns HTTP 409.

## Why This Is Safe

PostgreSQL updates acquire a row-level lock on the affected inventory row. Concurrent updates against the same row are serialized by the database. The `WHERE` predicate is evaluated against the current committed row version when the update proceeds. Therefore, two concurrent requests cannot both increment `reserved` beyond `onHand`.

## Why Not Naive Read-Then-Write

This is unsafe:

1. Request A reads available stock as `1`.
2. Request B reads available stock as `1`.
3. Both create reservations.
4. Stock is over-reserved.

The platform must not make reservation decisions from stale reads or frontend values.

## Alternative Acceptable Strategies

- `SELECT ... FOR UPDATE` around the inventory row, then validate and update inside the same transaction.
- Serializable transaction isolation with retry handling.

Atomic conditional update is preferred for the initial implementation because it is concise, efficient, and directly encodes the invariant in the database operation.

## Idempotency Interaction

When an idempotency key is provided, the service checks for an existing reservation with that key in the same transaction before attempting the stock update. If a matching reservation exists, the existing result is returned without reserving additional stock.

## Expiry Interaction

Expired reservations are released by a cleanup job that atomically marks pending expired reservations as released and decrements inventory reserved counts. Release operations are idempotent and guarded by reservation status.

