import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const baseUrl = process.env.TEST_BASE_URL ?? "http://localhost:3000";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function resetScarceInventory() {
  const product = await prisma.product.findUniqueOrThrow({
    where: { sku: "SCARCE-UNIT-1" }
  });
  const warehouse = await prisma.warehouse.findUniqueOrThrow({
    where: { code: "EAST" }
  });
  const inventory = await prisma.inventory.findUniqueOrThrow({
    where: {
      productId_warehouseId: {
        productId: product.id,
        warehouseId: warehouse.id
      }
    }
  });

  await prisma.reservation.deleteMany({
    where: { inventoryId: inventory.id }
  });
  await prisma.inventory.update({
    where: { id: inventory.id },
    data: {
      onHand: 1,
      reserved: 0
    }
  });

  return { product, warehouse };
}

async function reserve(productId: string, warehouseId: string) {
  return fetch(`${baseUrl}/api/reservations`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      productId,
      warehouseId,
      quantity: 1,
      idempotencyKey: crypto.randomUUID()
    })
  });
}

async function main() {
  const { product, warehouse } = await resetScarceInventory();

  const responses = await Promise.all([
    reserve(product.id, warehouse.id),
    reserve(product.id, warehouse.id)
  ]);
  const statuses = responses.map((response) => response.status).sort();

  assert(
    statuses[0] === 201 && statuses[1] === 409,
    `Expected one 201 and one 409, received ${statuses.join(", ")}`
  );

  const success = responses.find((response) => response.status === 201);
  assert(success, "Expected one successful response.");
  const payload = (await success.json()) as { reservation: { id: string } };

  const releaseResponse = await fetch(
    `${baseUrl}/api/reservations/${payload.reservation.id}/release`,
    { method: "POST" }
  );

  assert(
    releaseResponse.ok,
    `Expected cleanup release to succeed, received ${releaseResponse.status}`
  );

  console.log("Concurrency test passed: one reservation succeeded and one returned 409.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

