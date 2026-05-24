# Database Design

## Entities

### Product

Represents an item that can be reserved.

Fields:
- `id`
- `sku`
- `name`
- `description`
- `createdAt`
- `updatedAt`

Constraints:
- `sku` is unique.

### Warehouse

Represents a physical or logical stock location.

Fields:
- `id`
- `code`
- `name`
- `createdAt`
- `updatedAt`

Constraints:
- `code` is unique.

### Inventory

Represents stock for one product at one warehouse.

Fields:
- `id`
- `productId`
- `warehouseId`
- `onHand`
- `reserved`
- `createdAt`
- `updatedAt`

Constraints:
- `(productId, warehouseId)` is unique.
- `onHand >= 0`
- `reserved >= 0`
- `reserved <= onHand`

Available stock is `onHand - reserved`.

### Reservation

Represents a temporary claim on stock.

Fields:
- `id`
- `inventoryId`
- `productId`
- `warehouseId`
- `quantity`
- `status`
- `expiresAt`
- `confirmedAt`
- `releasedAt`
- `idempotencyKey`
- `createdAt`
- `updatedAt`

Statuses:
- `pending`
- `confirmed`
- `released`

Constraints:
- `quantity > 0`
- optional unique `(idempotencyKey)` when present.

## Important Indexes

- `Inventory(productId, warehouseId)` unique index.
- `Reservation(status, expiresAt)` for expiry cleanup.
- `Reservation(idempotencyKey)` unique partial behavior, represented as a nullable unique field in Prisma for the initial implementation.
- `Reservation(productId, warehouseId, status)` for listing and diagnostics.

## Stock Invariant

For every inventory row:

```text
0 <= reserved <= onHand
```

Pending reservations increase `reserved`. Released reservations decrease `reserved`. Confirmed reservations remain reflected in `reserved` until fulfillment semantics are added; in this MVP, confirmation means the reservation is no longer expirable and the stock remains committed.

