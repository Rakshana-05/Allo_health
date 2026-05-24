import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [east, west] = await Promise.all([
    prisma.warehouse.upsert({
      where: { code: "EAST" },
      update: { name: "East Fulfillment Center" },
      create: { code: "EAST", name: "East Fulfillment Center" }
    }),
    prisma.warehouse.upsert({
      where: { code: "WEST" },
      update: { name: "West Fulfillment Center" },
      create: { code: "WEST", name: "West Fulfillment Center" }
    })
  ]);

  const [monitor, keyboard, scarceItem] = await Promise.all([
    prisma.product.upsert({
      where: { sku: "MONITOR-27-4K" },
      update: {
        name: "27 inch 4K Monitor",
        description: "Color-accurate display for workstation setups."
      },
      create: {
        sku: "MONITOR-27-4K",
        name: "27 inch 4K Monitor",
        description: "Color-accurate display for workstation setups."
      }
    }),
    prisma.product.upsert({
      where: { sku: "KEYBOARD-MECH" },
      update: {
        name: "Mechanical Keyboard",
        description: "Hot-swappable keyboard with quiet tactile switches."
      },
      create: {
        sku: "KEYBOARD-MECH",
        name: "Mechanical Keyboard",
        description: "Hot-swappable keyboard with quiet tactile switches."
      }
    }),
    prisma.product.upsert({
      where: { sku: "SCARCE-UNIT-1" },
      update: {
        name: "Single Remaining Unit",
        description: "Seeded with one unit for concurrency testing."
      },
      create: {
        sku: "SCARCE-UNIT-1",
        name: "Single Remaining Unit",
        description: "Seeded with one unit for concurrency testing."
      }
    })
  ]);

  const inventoryRows = [
    { productId: monitor.id, warehouseId: east.id, onHand: 12 },
    { productId: monitor.id, warehouseId: west.id, onHand: 5 },
    { productId: keyboard.id, warehouseId: east.id, onHand: 20 },
    { productId: keyboard.id, warehouseId: west.id, onHand: 8 },
    { productId: scarceItem.id, warehouseId: east.id, onHand: 1 }
  ];

  for (const row of inventoryRows) {
    await prisma.inventory.upsert({
      where: {
        productId_warehouseId: {
          productId: row.productId,
          warehouseId: row.warehouseId
        }
      },
      update: {
        onHand: row.onHand,
        reserved: 0
      },
      create: {
        productId: row.productId,
        warehouseId: row.warehouseId,
        onHand: row.onHand,
        reserved: 0
      }
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

