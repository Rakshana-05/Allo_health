import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const baseUrl = process.env.TEST_BASE_URL ?? "http://localhost:3000";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function resetInventory() {
  const product = await prisma.product.findUniqueOrThrow({
    where: { sku: "KEYBOARD-MECH" }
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

  await prisma.reservation.deleteMany({ where: { inventoryId: inventory.id } });
  await prisma.inventory.update({
    where: { id: inventory.id },
    data: { onHand: 20, reserved: 0 }
  });

  return { product, warehouse, inventory };
}

async function main() {
  const { product, warehouse, inventory } = await resetInventory();

  const createResponse = await fetch(`${baseUrl}/api/reservations`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      productId: product.id,
      warehouseId: warehouse.id,
      quantity: 2,
      idempotencyKey: crypto.randomUUID()
    })
  });
  assert(createResponse.status === 201, `Expected create 201, got ${createResponse.status}`);
  const created = (await createResponse.json()) as { reservation: { id: string } };

  const confirmResponse = await fetch(
    `${baseUrl}/api/reservations/${created.reservation.id}/confirm`,
    { method: "POST" }
  );
  assert(confirmResponse.status === 200, `Expected confirm 200, got ${confirmResponse.status}`);

  const releaseConfirmedResponse = await fetch(
    `${baseUrl}/api/reservations/${created.reservation.id}/release`,
    { method: "POST" }
  );
  assert(
    releaseConfirmedResponse.status === 409,
    `Expected release confirmed 409, got ${releaseConfirmedResponse.status}`
  );

  const expiredReservation = await prisma.reservation.create({
    data: {
      inventoryId: inventory.id,
      productId: product.id,
      warehouseId: warehouse.id,
      quantity: 1,
      expiresAt: new Date(Date.now() - 60_000)
    }
  });
  await prisma.inventory.update({
    where: { id: inventory.id },
    data: { reserved: { increment: 1 } }
  });

  const expiredConfirmResponse = await fetch(
    `${baseUrl}/api/reservations/${expiredReservation.id}/confirm`,
    { method: "POST" }
  );
  assert(
    expiredConfirmResponse.status === 410,
    `Expected expired confirm 410, got ${expiredConfirmResponse.status}`
  );

  const released = await prisma.reservation.findUniqueOrThrow({
    where: { id: expiredReservation.id }
  });
  assert(released.status === "released", "Expected expired reservation to be released.");

  console.log("API flow test passed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

