import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/api/errors";
import { listWarehouses } from "@/lib/services/warehouses";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const warehouses = await listWarehouses();
    return NextResponse.json({ warehouses });
  } catch (error) {
    return handleRouteError(error);
  }
}
