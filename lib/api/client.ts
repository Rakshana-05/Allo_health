import type { ApiErrorResponse } from "@/types/api";

export type ProductSummary = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  inventory: Array<{
    inventoryId: string;
    warehouseId: string;
    warehouseCode: string;
    warehouseName: string;
    onHand: number;
    reserved: number;
    available: number;
  }>;
};

export type ReservationSummary = {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  status: "pending" | "confirmed" | "released";
  expiresAt: string;
  confirmedAt: string | null;
  releasedAt: string | null;
  createdAt: string;
};

export class ClientApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ClientApiError";
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T | ApiErrorResponse;

  if (!response.ok) {
    const errorPayload = payload as ApiErrorResponse;
    throw new ClientApiError(
      response.status,
      errorPayload.error.code,
      errorPayload.error.message
    );
  }

  return payload as T;
}

export async function createReservationRequest(input: {
  productId: string;
  warehouseId: string;
  quantity: number;
}) {
  const response = await fetch("/api/reservations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...input,
      idempotencyKey: crypto.randomUUID()
    })
  });

  return parseResponse<{ reservation: ReservationSummary }>(response);
}

export async function confirmReservationRequest(id: string) {
  const response = await fetch(`/api/reservations/${id}/confirm`, {
    method: "POST"
  });

  return parseResponse<{ reservation: ReservationSummary }>(response);
}

export async function releaseReservationRequest(id: string) {
  const response = await fetch(`/api/reservations/${id}/release`, {
    method: "POST"
  });

  return parseResponse<{ reservation: ReservationSummary }>(response);
}

export async function fetchReservationRequest(id: string) {
  const response = await fetch(`/api/reservations/${id}`, {
    cache: "no-store"
  });

  return parseResponse<{ reservation: ReservationSummary }>(response);
}

