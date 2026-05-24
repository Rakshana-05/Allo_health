# API Contract

All API route handlers return JSON. Request bodies are validated with Zod. Domain errors map to explicit HTTP status codes.

## GET /api/products

Returns products with inventory summaries.

Response `200`:

```json
{
  "products": [
    {
      "id": "uuid",
      "sku": "TSHIRT-BLK-M",
      "name": "Black T-Shirt",
      "description": "Midweight cotton",
      "inventory": [
        {
          "warehouseId": "uuid",
          "warehouseCode": "NYC",
          "onHand": 10,
          "reserved": 2,
          "available": 8
        }
      ]
    }
  ]
}
```

## GET /api/warehouses

Response `200`:

```json
{
  "warehouses": [
    {
      "id": "uuid",
      "code": "NYC",
      "name": "New York"
    }
  ]
}
```

## POST /api/reservations

Creates a pending reservation.

Request:

```json
{
  "productId": "uuid",
  "warehouseId": "uuid",
  "quantity": 1,
  "idempotencyKey": "optional-client-generated-key"
}
```

Response `201`:

```json
{
  "reservation": {
    "id": "uuid",
    "productId": "uuid",
    "warehouseId": "uuid",
    "quantity": 1,
    "status": "pending",
    "expiresAt": "2026-05-24T12:15:00.000Z"
  }
}
```

Errors:
- `400` invalid request.
- `404` product, warehouse, or inventory row not found.
- `409` insufficient stock.

## POST /api/reservations/:id/confirm

Confirms a pending reservation before expiry.

Response `200`:

```json
{
  "reservation": {
    "id": "uuid",
    "status": "confirmed",
    "confirmedAt": "2026-05-24T12:10:00.000Z"
  }
}
```

Errors:
- `404` reservation not found.
- `410` reservation expired.
- `409` reservation already released or confirmed when the requested transition is invalid.

## POST /api/reservations/:id/release

Releases a pending reservation and returns stock to availability.

Response `200`:

```json
{
  "reservation": {
    "id": "uuid",
    "status": "released",
    "releasedAt": "2026-05-24T12:11:00.000Z"
  }
}
```

Errors:
- `404` reservation not found.
- `409` reservation already confirmed.

## Error Shape

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Insufficient stock for this reservation."
  }
}
```

