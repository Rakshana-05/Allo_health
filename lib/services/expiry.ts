import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

type ExpiredReservationRow = {
  id: string;
  inventoryId: string;
  quantity: number;
};

export async function releaseExpiredReservations(limit = 100) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<ExpiredReservationRow[]>`
      UPDATE "Reservation"
      SET "status" = 'released',
          "releasedAt" = NOW(),
          "updatedAt" = NOW()
      WHERE "id" IN (
        SELECT "id"
        FROM "Reservation"
        WHERE "status" = 'pending'
          AND "expiresAt" <= NOW()
        ORDER BY "expiresAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING "id", "inventoryId", "quantity"
    `;

    for (const row of rows) {
      await tx.inventory.update({
        where: { id: row.inventoryId },
        data: {
          reserved: {
            decrement: row.quantity
          }
        }
      });
    }

    return {
      releasedCount: rows.length,
      reservationIds: rows.map((row) => row.id)
    };
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted
  });
}

