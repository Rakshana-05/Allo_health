import { z } from "zod";
import { uuidSchema } from "./common";

export const createReservationSchema = z.object({
  productId: uuidSchema,
  warehouseId: uuidSchema,
  quantity: z.number().int().positive().max(1000),
  idempotencyKey: z.string().trim().min(8).max(128).optional()
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

