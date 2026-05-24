"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ClientApiError,
  confirmReservationRequest,
  releaseReservationRequest,
  type ReservationSummary
} from "@/lib/api/client";
import { useCountdown } from "@/hooks/useCountdown";

type ReservationCheckoutProps = {
  initialReservation: ReservationSummary;
};

export function ReservationCheckout({
  initialReservation
}: ReservationCheckoutProps) {
  const router = useRouter();
  const [reservation, setReservation] = useState(initialReservation);
  const [pendingAction, setPendingAction] = useState<"confirm" | "release" | null>(
    null
  );
  const [message, setMessage] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const countdown = useCountdown(reservation.expiresAt);
  const isPending = reservation.status === "pending";
  const isExpired = isPending && countdown.isExpired;

  async function confirm() {
    setPendingAction("confirm");
    setMessage(null);
    try {
      const result = await confirmReservationRequest(reservation.id);
      setReservation(result.reservation);
      setMessage({ kind: "success", text: "Reservation confirmed." });
      router.refresh();
    } catch (error) {
      if (error instanceof ClientApiError) {
        setMessage({ kind: "error", text: error.message });
      } else {
        setMessage({ kind: "error", text: "Unable to confirm reservation." });
      }
      router.refresh();
    } finally {
      setPendingAction(null);
    }
  }

  async function release() {
    setPendingAction("release");
    setMessage(null);
    try {
      const result = await releaseReservationRequest(reservation.id);
      setReservation(result.reservation);
      setMessage({ kind: "success", text: "Reservation released." });
      router.refresh();
    } catch (error) {
      if (error instanceof ClientApiError) {
        setMessage({ kind: "error", text: error.message });
      } else {
        setMessage({ kind: "error", text: "Unable to release reservation." });
      }
      router.refresh();
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      {message ? (
        <div
          className={`flex items-center gap-2 rounded-md border px-4 py-3 text-sm ${
            message.kind === "error"
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "border-primary/30 bg-primary/5 text-primary"
          }`}
        >
          {message.kind === "error" ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          {message.text}
        </div>
      ) : null}

      <section className="rounded-lg border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Reservation
            </p>
            <h1 className="mt-2 break-all text-2xl font-semibold tracking-normal">
              {reservation.id}
            </h1>
          </div>
          <span className="rounded-md border px-3 py-1 text-sm capitalize">
            {reservation.status}
          </span>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border p-4">
            <dt className="text-sm text-muted-foreground">Quantity</dt>
            <dd className="mt-1 text-2xl font-semibold">{reservation.quantity}</dd>
          </div>
          <div className="rounded-md border p-4">
            <dt className="text-sm text-muted-foreground">Expires in</dt>
            <dd className="mt-1 text-2xl font-semibold">
              {isPending ? countdown.label : "Closed"}
            </dd>
          </div>
        </dl>

        {isExpired ? (
          <div className="mt-5 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            This reservation has expired. Confirming it will return HTTP 410 and release the stock.
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            disabled={!isPending || isExpired || pendingAction !== null}
            onClick={confirm}
          >
            {pendingAction === "confirm" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="mr-2 h-4 w-4" />
            )}
            Confirm
          </Button>
          <Button
            disabled={!isPending || pendingAction !== null}
            variant="outline"
            onClick={release}
          >
            {pendingAction === "release" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="mr-2 h-4 w-4" />
            )}
            Release
          </Button>
        </div>
      </section>
    </div>
  );
}

