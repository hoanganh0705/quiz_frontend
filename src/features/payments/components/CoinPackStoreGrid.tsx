"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

import { Coins, Loader2, QrCode, Sparkles } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import { env } from "@/shared/config/env";

import {
  WALLET_BALANCE_MAX,
  formatMinorCurrency,
  getPackTotalCoins,
} from "../constants/payment.constants";
import { useCreatePaymentOrder } from "../hooks/useCreatePaymentOrder";
import { usePaymentProducts } from "../hooks/usePaymentProducts";

import type { PaymentProduct } from "../types/payment.types";

export interface CoinPackStoreGridProps {
  currentBalance: number;
}

export function CoinPackStoreGrid({
  currentBalance,
}: CoinPackStoreGridProps): React.ReactElement | null {
  const router = useRouter();
  const toast = useToast();
  const [activeSku, setActiveSku] = useState<string | null>(null);
  const { data: products, isLoading, isError, refetch } = usePaymentProducts({
    currency: "VND",
    type: "coin_pack",
  });
  const createOrder = useCreatePaymentOrder();

  const handleSelectPack = useCallback(
    async (product: PaymentProduct) => {
      setActiveSku(product.sku);
      try {
        const order = await createOrder.mutateAsync(product.sku);
        router.push(`/payments/${order.orderId}`);
      } catch (error) {
        pushErrorToast(toast, error, "Couldn't create checkout order");
      } finally {
        setActiveSku(null);
      }
    },
    [createOrder, router, toast],
  );

  if (!env.paymentsEnabled) {
    return null;
  }

  return (
    <section
      aria-labelledby="coins-topup-heading"
      data-testid="coin-pack-store-section"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-border/40">
        <div>
          <h2
            id="coins-topup-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2"
          >
            <QrCode className="h-5 w-5 text-brand" aria-hidden="true" />
            <span>Top Up Coins via VietQR</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Instant bank transfer with 0% gateway fee — coins credit
            automatically within seconds.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-48 rounded-xl border bg-muted/40 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <Card className="rounded-xl border bg-card p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load coin packs right now.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
          >
            Retry
          </Button>
        </Card>
      ) : !products || products.length === 0 ? null : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {products.map((product) => {
            const { baseCoins, bonusCoins, totalCoins } = getPackTotalCoins(
              product.grantConfig,
            );
            const exceedsCap =
              currentBalance + totalCoins > WALLET_BALANCE_MAX;
            const isSubmittingThis =
              createOrder.isPending && activeSku === product.sku;

            return (
              <Card
                key={product.productId}
                className="rounded-xl border bg-card/85 p-5 shadow-xs flex flex-col justify-between gap-4 transition-colors hover:border-brand/40"
                data-testid={`coin-pack-card-${product.sku}`}
              >
                <CardHeader className="p-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base font-bold text-foreground">
                      {product.name}
                    </CardTitle>
                    {bonusCoins > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />+
                        {bonusCoins.toLocaleString("en-US")} bonus
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-2xl font-extrabold tabular-nums text-amber-700 dark:text-amber-400">
                      <Coins className="h-5 w-5" aria-hidden="true" />
                      {totalCoins.toLocaleString("en-US")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {bonusCoins > 0
                        ? `(${baseCoins.toLocaleString("en-US")} + ${bonusCoins.toLocaleString("en-US")})`
                        : "coins"}
                    </span>
                  </div>
                  {product.description ? (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {product.description}
                    </p>
                  ) : null}
                </CardHeader>

                <CardContent className="p-0 space-y-2">
                  {exceedsCap ? (
                    <p
                      className="text-xs text-amber-700 dark:text-amber-400"
                      data-testid={`coin-pack-cap-warning-${product.sku}`}
                    >
                      Exceeds maximum wallet limit (
                      {WALLET_BALANCE_MAX.toLocaleString("en-US")} coins).
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    className="w-full rounded-md font-mono font-semibold tabular-nums"
                    disabled={exceedsCap || createOrder.isPending}
                    onClick={() => {
                      void handleSelectPack(product);
                    }}
                    data-testid={`buy-pack-btn-${product.sku}`}
                  >
                    {isSubmittingThis ? (
                      <Loader2
                        className="h-4 w-4 mr-2 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    Buy for{" "}
                    {formatMinorCurrency(product.amountMinor, product.currency)}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
