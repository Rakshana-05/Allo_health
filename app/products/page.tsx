import { ProductList } from "@/components/products/product-list";
import { listProducts } from "@/lib/services/products";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const products = await listProducts();

  return (
    <main className="min-h-screen bg-background px-6 py-8 text-foreground">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Products
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal">
            Reserve inventory
          </h1>
        </div>
        <ProductList products={products} />
      </div>
    </main>
  );
}

