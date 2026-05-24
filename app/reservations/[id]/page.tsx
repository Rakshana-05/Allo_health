import Link from "next/link";
import { notFound } from "next/navigation";
import { ReservationCheckout } from "@/components/reservations/reservation-checkout";
import { ApiError } from "@/lib/api/errors";
import { getReservation } from "@/lib/services/reservations";
import { routeIdSchema } from "@/lib/validators/common";

export const dynamic = "force-dynamic";

type ReservationPageProps = {
  params: {
    id: string;
  };
};

export default async function ReservationPage({ params }: ReservationPageProps) {
  const parsed = routeIdSchema.safeParse(params);
  if (!parsed.success) {
    notFound();
  }

  try {
    const reservation = await getReservation(parsed.data.id);
    return (
      <main className="min-h-screen bg-background px-6 py-8 text-foreground">
        <div className="mx-auto mb-6 max-w-3xl">
          <Link className="text-sm font-medium text-primary" href="/products">
            Back to products
          </Link>
        </div>
        <ReservationCheckout initialReservation={reservation} />
      </main>
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}

