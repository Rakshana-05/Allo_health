import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/api/errors";
import { createReservationSchema } from "@/lib/validators/reservations";
import { createReservation } from "@/lib/services/reservations";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = createReservationSchema.parse(await request.json());
    const reservation = await createReservation(body);
    return NextResponse.json({ reservation }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
