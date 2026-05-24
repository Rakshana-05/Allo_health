import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const routeIdSchema = z.object({
  id: uuidSchema
});

