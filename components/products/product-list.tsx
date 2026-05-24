"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Loader2, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ClientApiError,
  createReservationRequest,
  type ProductSummary
} from "@/lib/api/client";
import { usePolling } from "@/hooks/usePolling";

type ProductListProps = {
  products: ProductSummary[];
};

export function ProductList({ products }: ProductListProps) {
  const router = useRouter();
  const [selectedWarehouseByProduct, setSelectedWarehouseByProduct] = useState<
    Record<string, string>
  >({});
  const [quantityByProduct, setQuantityByProduct] = useState<Record<string, number>>(
    {}
  );
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [, startTransition] = useTransition();

  const refresh = useCallback(() => {
    startTransition(() => router.refresh());
  }, [router]);

  usePolling(refresh, 8000);

  const defaultWarehouse = useMemo(() => {
    const entries: Record<string, string> = {};
    for (const product of products) {
      const firstAvailable =
        product.inventory.find((row) => row.available > 0) ?? product.inventory[0];
      if (firstAvailable) {
        entries[product.id] = firstAvailable.warehouseId;
      }
    }
    return entries;
  }, [products]);

  async function reserve(product: ProductSummary) {
    const warehouseId =
      selectedWarehouseByProduct[product.id] ?? defaultWarehouse[product.id];
    const quantity = quantityByProduct[product.id] ?? 1;

    if (!warehouseId) {
      setMessage({ kind: "error", text: "No warehouse inventory exists for this product." });
      return;
    }

    setPendingProductId(product.id);
    setMessage(null);

    try {
      const result = await createReservationRequest({
        productId: product.id,
        warehouseId,
        quantity
      });
      setMessage({ kind: "success", text: "Reservation created. Continue checkout before it expires." });
      router.push(`/reservations/${result.reservation.id}`);
    } catch (error) {
      if (error instanceof ClientApiError) {
        setMessage({ kind: "error", text: error.message });
      } else {
        setMessage({ kind: "error", text: "Unable to create reservation." });
      }
      refresh();
    } finally {
      setPendingProductId(null);
    }
  }

  return (
    <div className="space-y-5">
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

      <div className="grid gap-4">
        {products.map((product) => {
          const selectedWarehouseId =
            selectedWarehouseByProduct[product.id] ?? defaultWarehouse[product.id];
          const selectedInventory = product.inventory.find(
            (row) => row.warehouseId === selectedWarehouseId
          );
          const quantity = quantityByProduct[product.id] ?? 1;
          const isPending = pendingProductId === product.id;

          return (
            <article
              key={product.id}
              className="rounded-lg border bg-card p-5 text-card-foreground shadow-sm"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <PackageCheck className="h-4 w-4" />
                    <span>{product.sku}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-semibold tracking-normal">
                    {product.name}
                  </h2>
                  {product.description ? (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                      {product.description}
                    </p>
                  ) : null}
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {product.inventory.map((row) => (
                      <div key={row.inventoryId} className="rounded-md border p-3">
                        <div className="text-sm font-medium">{row.warehouseCode}</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          {row.available} available of {row.onHand}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid w-full gap-3 sm:max-w-xs">
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Warehouse</span>
                    <select
                      className="h-10 rounded-md border bg-background px-3"
                      value={selectedWarehouseId ?? ""}
                      onChange={(event) =>
                        setSelectedWarehouseByProduct((current) => ({
                          ...current,
                          [product.id]: event.target.value
                        }))
                      }
                    >
                      {product.inventory.map((row) => (
                        <option key={row.inventoryId} value={row.warehouseId}>
                          {row.warehouseCode} ({row.available} available)
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">
                    <span className="font-medium">Quantity</span>
                    <input
                      className="h-10 rounded-md border bg-background px-3"
                      min={1}
                      max={1000}
                      type="number"
                      value={quantity}
                      onChange={(event) =>
                        setQuantityByProduct((current) => ({
                          ...current,
                          [product.id]: Math.max(1, Number(event.target.value))
                        }))
                      }
                    />
                  </label>
                  <Button
                    disabled={
                      isPending ||
                      !selectedInventory ||
                      selectedInventory.available <= 0 ||
                      quantity <= 0
                    }
                    onClick={() => reserve(product)}
                  >
                    {isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Reserve stock
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

