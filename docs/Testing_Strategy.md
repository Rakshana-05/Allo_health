# Testing Strategy

## Critical Cases

The highest-priority test is simultaneous reservation for a single remaining unit. The expected result is exactly one HTTP 201 and exactly one HTTP 409.

## Scripts

Run these against a local or preview server with a test database:

```text
npm run test:concurrency
npm run test:api
```

Set `TEST_BASE_URL` when the server is not on `http://localhost:3000`.

## Manual QA Checklist

- Seed the database.
- Open `/products`.
- Reserve a normal product and confirm it before expiry.
- Reserve a normal product and release it.
- Reserve the seeded `SCARCE-UNIT-1` product from two clients at the same time.
- Verify one scarce reservation succeeds and the other returns HTTP 409.
- Create an expired pending reservation and confirm it.
- Verify confirm-after-expiry returns HTTP 410 and inventory reserved count decreases.
- Run the expiry cleanup job with a valid `x-job-secret`.
- Verify repeated cleanup calls do not decrement stock more than once.

## Concurrency Notes

The concurrency script resets the seeded scarce inventory row and sends two reservation creation requests concurrently. It validates HTTP status codes, then releases the successful reservation to clean up the test state.

## API Flow Notes

The API script validates:
- create reservation
- confirm reservation
- reject release of confirmed reservation
- confirm-after-expiry returns HTTP 410
- expired reservation stock is returned

