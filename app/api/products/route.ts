import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/api/errors";
import { listProducts } from "@/lib/services/products";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listProducts();
    return NextResponse.json({ products });
  } catch (error) {
    return handleRouteError(error);
  }
}
