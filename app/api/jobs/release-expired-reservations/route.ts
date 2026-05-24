import { NextResponse } from "next/server";
import { handleRouteError, unauthorized } from "@/lib/api/errors";
import { releaseExpiredReservations } from "@/lib/services/expiry";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const expected = process.env.EXPIRY_JOB_SECRET;
    const actual = request.headers.get("x-job-secret");

    if (!expected || actual !== expected) {
      throw unauthorized();
    }

    const result = await releaseExpiredReservations();
    return NextResponse.json(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
