import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center gap-8 px-6 py-12">
        <div className="max-w-3xl">
          <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Inventory Reservation Platform
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
            Database-enforced reservations for scarce stock.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
            This project is being implemented ticket by ticket with PostgreSQL as the source of truth for inventory correctness.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/products"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
          >
            View products
          </Link>
        </div>
      </section>
    </main>
  );
}
