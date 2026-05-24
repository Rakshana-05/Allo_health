import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/api/errors";
import { confirmReservation } from "@/lib/services/reservations";
import { routeIdSchema } from "@/lib/validators/common";

type RouteContext = {
  params: {
    id: string;
  };
};

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = routeIdSchema.parse(context.params);
    const reservation = await confirmReservation(id);
    return NextResponse.json({ reservation });
  } catch (error) {
    return handleRouteError(error);
  }
}
