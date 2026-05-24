import { prisma } from "@/lib/db/prisma";

export async function listWarehouses() {
  return prisma.warehouse.findMany({
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      name: true
    }
  });
}

