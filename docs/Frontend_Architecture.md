# Frontend Architecture

## Pages

### Product Listing Page

Path: `/products`

Responsibilities:
- List products and warehouse availability.
- Allow the user to select a product, warehouse, and quantity.
- Start a reservation request.
- Display loading states and reservation errors.

### Reservation Checkout Page

Path: `/reservations/[id]`

Responsibilities:
- Display reservation details.
- Show a live countdown to expiry.
- Allow confirm or release.
- Disable buttons during requests.
- Refresh state after mutation.
- Display expired state clearly when the countdown reaches zero or the API returns HTTP 410.

## Data Fetching

Server components load initial product and reservation state where practical. Client components handle mutations and timer behavior. After confirm or release, the client refreshes data from the server.

## Real-Time Updates

Initial implementation uses polling on product inventory summaries and reservation detail pages. This keeps deployment simple and avoids requiring sticky connections. The polling interval should be short enough for user feedback but not treated as correctness-critical.

## Optimistic UI Rules

Optimistic updates are allowed only for visual affordances that do not assert final stock ownership. For example, a button may show a pending loading state immediately, but the UI must not claim a reservation succeeded until the server returns `201`.

## Error Handling

Common API errors are mapped into clear UI messages:
- `400`: invalid input.
- `404`: item not found.
- `409`: insufficient stock or invalid state transition.
- `410`: reservation expired.

## Component Organization

- shadcn/ui primitives live in `components/ui`.
- Domain components live in `components/products` and `components/reservations`.
- API client helpers live in `lib/api`.
- Hooks for timers and polling live in `hooks`.

