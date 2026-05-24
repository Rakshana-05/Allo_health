import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiErrorCode, ApiErrorResponse } from "@/types/api";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ApiErrorCode,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string
) {
  return NextResponse.json<ApiErrorResponse>(
    {
      error: {
        code,
        message
      }
    },
    { status }
  );
}

export function handleRouteError(error: unknown) {
  if (error instanceof ApiError) {
    return apiError(error.status, error.code, error.message);
  }

  if (error instanceof ZodError) {
    return apiError(400, "INVALID_REQUEST", error.issues[0]?.message ?? "Invalid request.");
  }

  console.error(error);
  return apiError(500, "INTERNAL_ERROR", "An unexpected error occurred.");
}

export const notFound = (message = "Resource not found.") =>
  new ApiError(404, "NOT_FOUND", message);

export const conflict = (
  code: Extract<ApiErrorCode, "INSUFFICIENT_STOCK" | "INVALID_RESERVATION_STATE">,
  message: string
) => new ApiError(409, code, message);

export const expired = (message = "Reservation has expired.") =>
  new ApiError(410, "RESERVATION_EXPIRED", message);

export const unauthorized = (message = "Unauthorized.") =>
  new ApiError(401, "UNAUTHORIZED", message);

