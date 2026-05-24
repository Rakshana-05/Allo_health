import { Prisma, ReservationStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { conflict, expired, notFound } from "@/lib/api/errors";
import { reservationExpiryFrom } from "./config";
import type { CreateReservationInput } from "@/lib/validators/reservations";

type InventoryUpdateResult = {
  id: string;
  productId: string;
  warehouseId: string;
  onHand: number;
  reserved: number;
};

function serializeReservation(reservation: {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  status: ReservationStatus;
  expiresAt: Date;
  confirmedAt: Date | null;
  releasedAt: Date | null;
  createdAt: Date;
}) {
  return {
    id: reservation.id,
    productId: reservation.productId,
    warehouseId: reservation.warehouseId,
    quantity: reservation.quantity,
    status: reservation.status,
    expiresAt: reservation.expiresAt.toISOString(),
    confirmedAt: reservation.confirmedAt?.toISOString() ?? null,
    releasedAt: reservation.releasedAt?.toISOString() ?? null,
    createdAt: reservation.createdAt.toISOString()
  };
}

export async function getReservation(id: string) {
  const reservation = await prisma.reservation.findUnique({
    where: { id }
  });

  if (!reservation) {
    throw notFound("Reservation not found.");
  }

  if (reservation.status === "pending" && reservation.expiresAt <= new Date()) {
    const released = await releaseExpiredReservation(id);
    return serializeReservation(released);
  }

  return serializeReservation(reservation);
}

export async function createReservation(input: CreateReservationInput) {
  try {
    const reservation = await prisma.$transaction(async (tx) => {
      if (input.idempotencyKey) {
        const existing = await tx.reservation.findUnique({
          where: { idempotencyKey: input.idempotencyKey }
        });

        if (existing) {
          return existing;
        }
      }

      const inventory = await tx.inventory.findUnique({
        where: {
          productId_warehouseId: {
            productId: input.productId,
            warehouseId: input.warehouseId
          }
        },
        select: { id: true }
      });

      if (!inventory) {
        throw notFound("Inventory not found for product and warehouse.");
      }

      const updatedRows = await tx.$queryRaw<InventoryUpdateResult[]>`
        UPDATE "Inventory"
        SET "reserved" = "reserved" + ${input.quantity},
            "updatedAt" = NOW()
        WHERE "id" = ${inventory.id}::uuid
          AND ("onHand" - "reserved") >= ${input.quantity}
        RETURNING "id", "productId", "warehouseId", "onHand", "reserved"
      `;

      const updatedInventory = updatedRows[0];

      if (!updatedInventory) {
        throw conflict(
          "INSUFFICIENT_STOCK",
          "Insufficient stock for this reservation."
        );
      }

      return tx.reservation.create({
        data: {
          inventoryId: updatedInventory.id,
          productId: input.productId,
          warehouseId: input.warehouseId,
          quantity: input.quantity,
          expiresAt: reservationExpiryFrom(),
          idempotencyKey: input.idempotencyKey
        }
      });
    });

    return serializeReservation(reservation);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002" &&
      input.idempotencyKey
    ) {
      const existing = await prisma.reservation.findUnique({
        where: { idempotencyKey: input.idempotencyKey }
      });

      if (existing) {
        return serializeReservation(existing);
      }
    }

    throw error;
  }
}

export async function confirmReservation(id: string) {
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.reservation.findUnique({
      where: { id }
    });

    if (!current) {
      throw notFound("Reservation not found.");
    }

    if (current.status === "confirmed") {
      return { reservation: current, expired: false };
    }

    if (current.status === "released") {
      throw conflict(
        "INVALID_RESERVATION_STATE",
        "Released reservations cannot be confirmed."
      );
    }

    if (current.expiresAt <= new Date()) {
      const released = await releasePendingReservationInTransaction(tx, current.id);
      return { reservation: released ?? current, expired: true };
    }

    const updated = await tx.reservation.updateMany({
      where: {
        id,
        status: "pending",
        expiresAt: {
          gt: new Date()
        }
      },
      data: {
        status: "confirmed",
        confirmedAt: new Date()
      }
    });

    if (updated.count !== 1) {
      const latest = await tx.reservation.findUniqueOrThrow({ where: { id } });
      return { reservation: latest, expired: latest.expiresAt <= new Date() };
    }

    const confirmed = await tx.reservation.findUniqueOrThrow({
      where: { id }
    });

    return { reservation: confirmed, expired: false };
  });

  if (result.expired) {
    throw expired("Reservation expired and has been released.");
  }

  return serializeReservation(result.reservation);
}

export async function releaseReservation(id: string) {
  const reservation = await prisma.$transaction(async (tx) => {
    const current = await tx.reservation.findUnique({
      where: { id }
    });

    if (!current) {
      throw notFound("Reservation not found.");
    }

    if (current.status === "released") {
      return current;
    }

    if (current.status === "confirmed") {
      throw conflict(
        "INVALID_RESERVATION_STATE",
        "Confirmed reservations cannot be released."
      );
    }

    const released = await releasePendingReservationInTransaction(tx, id);
    return released ?? current;
  });

  return serializeReservation(reservation);
}

export async function releaseExpiredReservation(id: string) {
  const reservation = await prisma.$transaction(async (tx) => {
    const current = await tx.reservation.findUnique({
      where: { id }
    });

    if (!current) {
      throw notFound("Reservation not found.");
    }

    if (current.status !== "pending") {
      return current;
    }

    if (current.expiresAt > new Date()) {
      return current;
    }

    return (await releasePendingReservationInTransaction(tx, id)) ?? current;
  });

  return reservation;
}

async function releasePendingReservationInTransaction(
  tx: Prisma.TransactionClient,
  id: string
) {
  const updated = await tx.reservation.updateMany({
    where: {
      id,
      status: "pending"
    },
    data: {
      status: "released",
      releasedAt: new Date()
    }
  });

  if (updated.count !== 1) {
    return null;
  }

  const reservation = await tx.reservation.findUniqueOrThrow({
    where: { id }
  });

  await tx.inventory.update({
    where: { id: reservation.inventoryId },
    data: {
      reserved: {
        decrement: reservation.quantity
      }
    }
  });

  return reservation;
}
