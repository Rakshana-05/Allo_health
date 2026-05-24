import { prisma } from "@/lib/db/prisma";

export async function listProducts() {
  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
    include: {
      inventory: {
        orderBy: { warehouse: { code: "asc" } },
        include: {
          warehouse: true
        }
      }
    }
  });

  return products.map((product) => ({
    id: product.id,
    sku: product.sku,
    name: product.name,
    description: product.description,
    inventory: product.inventory.map((row) => ({
      inventoryId: row.id,
      warehouseId: row.warehouseId,
      warehouseCode: row.warehouse.code,
      warehouseName: row.warehouse.name,
      onHand: row.onHand,
      reserved: row.reserved,
      available: row.onHand - row.reserved
    }))
  }));
}

