"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Check,
  Crown,
  Loader2,
  Minus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { useToast } from "@/providers/ToastProvider";

import {
  PaymentOrderHistoryList,
  formatMinorCurrency,
  useCreatePaymentOrder,
  usePaymentProducts,
} from "@/features/payments";
import { useUser } from "@/features/users/store/user-store";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/loading-states";

import { PAGE_CONTAINER_CLASS } from "@/shared/layout/constants";

import { useVipStatus } from "../hooks/useVipStatus";

import { VipAvatarRing } from "./VipAvatarRing";
import { VipBadge } from "./VipBadge";

import type React from "react";
import type { PaymentProduct } from "@/features/payments";

interface ComparisonRow {
  readonly feature: string;
  readonly free: string | boolean;
  readonly vip: string | boolean;
}

const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    feature: "Live Battle Room Capacity",
    free: "Up to 30 players",
    vip: "Up to 100 players",
  },
  {
    feature: "Bookmark Collections",
    free: "Up to 3 collections",
    vip: "Unlimited",
  },
  {
    feature: "Attempt History & Accuracy Trends",
    free: "Last 30 days",
    vip: "Full lifetime history",
  },
  {
    feature: "Practice Missed Questions (0 XP)",
    free: false,
    vip: true,
  },
  {
    feature: "VIP Avatar Ring & Profile Badge",
    free: false,
    vip: true,
  },
  {
    feature: "Quiz Creation & Creator Analytics",
    free: "Unlimited",
    vip: "Unlimited",
  },
  {
    feature: "Daily Challenge Streak Freezes (3 / 7 / 14d)",
    free: "Earned in gameplay",
    vip: "Earned in gameplay",
  },
];

function getDurationDays(product: PaymentProduct): number {
  const raw = product.grantConfig?.durationDays ?? product.grantConfig?.passDays;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
}

function getPassTag(sku: string): string | null {
  if (sku.includes("90d")) return "Most Popular";
  if (sku.includes("365d")) return "Best Value";
  return null;
}

function renderCellValue(value: string | boolean): React.ReactNode {
  if (value === true) {
    return (
      <span className="inline-flex items-center justify-center text-blue-600 dark:text-indigo-400">
        <Check className="h-4 w-4" aria-label="Included" />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center justify-center text-muted-foreground/60">
        <Minus className="h-4 w-4" aria-label="Not included" />
      </span>
    );
  }
  return <span>{value}</span>;
}

export function VipPage(): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const user = useUser();
  const vipQuery = useVipStatus();
  const productsQuery = usePaymentProducts({
    currency: "VND",
    type: "subscription_pass",
  });
  const createOrderMutation = useCreatePaymentOrder();
  const [purchasingSku, setPurchasingSku] = useState<string | null>(null);

  const sortedProducts = useMemo(() => {
    const list = productsQuery.data ?? [];
    return [...list]
      .filter((p) => p.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [productsQuery.data]);

  const avatarLabel = useMemo(() => {
    const label = user?.displayName || user?.username || "U";
    return label.slice(0, 2).toUpperCase();
  }, [user?.displayName, user?.username]);

  const handleBuyPass = useCallback(
    async (sku: string) => {
      setPurchasingSku(sku);
      createOrderMutation.resetIdempotencyIntent();
      try {
        const order = await createOrderMutation.mutateAsync(sku);
        router.push(`/payments/${order.orderId}`);
      } catch (error) {
        pushErrorToast(toast, error, "Couldn't start VIP checkout");
      } finally {
        setPurchasingSku(null);
      }
    },
    [createOrderMutation, router, toast],
  );

  const vipStatus = vipQuery.data;
  const isVip = Boolean(vipStatus?.isVip);

  return (
    <div
      className={`${PAGE_CONTAINER_CLASS} space-y-8`}
      data-testid="vip-page"
    >
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            QuizHub VIP
          </h1>
          {isVip ? <VipBadge size="sm" /> : null}
        </div>
        <p className="max-w-2xl text-sm sm:text-base text-muted-foreground text-pretty">
          Prepaid passes for larger live rooms, unlimited study collections,
          lifetime attempt history, and focused missed-question drills with no
          auto-renewal.
        </p>
      </header>

      {/* Active VIP Membership Status */}
      {isVip && vipStatus ? (
        <Card
          className="rounded-xl border border-blue-500/30 bg-card shadow-xs"
          data-testid="vip-active-card"
        >
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <VipAvatarRing isVip size="md" gapClassName="bg-card">
                <Avatar className="h-12 w-12">
                  {user?.avatarUrl ? (
                    <AvatarImage
                      src={user.avatarUrl}
                      alt={user.displayName || user.username}
                    />
                  ) : null}
                  <AvatarFallback className="bg-brand/15 text-brand font-semibold">
                    {avatarLabel}
                  </AvatarFallback>
                </Avatar>
              </VipAvatarRing>

              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-base font-bold text-foreground">
                    VIP Pass Active
                  </p>
                  <VipBadge />
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {vipStatus.daysRemaining}
                  </span>{" "}
                  {vipStatus.daysRemaining === 1 ? "day" : "days"} remaining
                  {vipStatus.vipExpiresAt
                    ? ` · Expires ${new Date(vipStatus.vipExpiresAt).toLocaleDateString()}`
                    : ""}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground max-w-xs">
              Purchasing another pass automatically stacks onto your current
              expiry date.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {/* Prepaid VIP Pass Cards */}
      <section className="space-y-4" aria-labelledby="vip-passes-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="vip-passes-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {isVip ? "Extend Your VIP Pass" : "Choose a Prepaid Pass"}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            Instant activation upon payment
          </span>
        </div>

        {productsQuery.isLoading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
            data-testid="vip-passes-loading"
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-56 rounded-xl border bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        ) : productsQuery.isError ? (
          <ErrorState
            title="Couldn't load VIP passes"
            message="Please retry in a moment."
            onRetry={() => void productsQuery.refetch()}
          />
        ) : sortedProducts.length === 0 ? (
          <Card className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            No VIP passes are currently available. Please check back soon.
          </Card>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
            data-testid="vip-passes-grid"
          >
            {sortedProducts.map((product) => {
              const durationDays = getDurationDays(product);
              const tag = getPassTag(product.sku);
              const isHighlighted = product.sku.includes("90d");
              const isBusy =
                createOrderMutation.isPending && purchasingSku === product.sku;
              const monthlyApprox = Math.round(
                (product.amountMinor / durationDays) * 30,
              );

              return (
                <Card
                  key={product.productId}
                  className={`rounded-xl border bg-card flex flex-col justify-between transition-all hover:-translate-y-0.5 ${
                    isHighlighted
                      ? "border-blue-500/60 shadow-sm ring-1 ring-blue-500/20"
                      : "border-border"
                  }`}
                  data-testid={`vip-pass-card-${product.sku}`}
                >
                  <CardHeader className="space-y-2 pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base font-bold text-foreground">
                        {product.name}
                      </CardTitle>
                      {tag ? (
                        <Badge
                          variant={isHighlighted ? "default" : "secondary"}
                          className="rounded-full text-[11px]"
                        >
                          {tag}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
                        {formatMinorCurrency(
                          product.amountMinor,
                          product.currency,
                        )}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        / {durationDays} days
                      </span>
                    </div>
                    {durationDays > 30 ? (
                      <p className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                        ~{formatMinorCurrency(monthlyApprox, product.currency)} /
                        30 days
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        One-time payment · No recurring billing
                      </p>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-4 pt-0">
                    {product.description ? (
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {product.description}
                      </p>
                    ) : null}
                    <Button
                      type="button"
                      variant={isHighlighted ? "default" : "outline"}
                      className="w-full min-w-0 gap-1.5 px-2.5 text-xs lg:text-sm rounded-md"
                      disabled={createOrderMutation.isPending}
                      onClick={() => {
                        void handleBuyPass(product.sku);
                      }}
                      data-testid={`buy-vip-btn-${product.sku}`}
                    >
                      {isBusy ? (
                        <Loader2
                          className="h-4 w-4 shrink-0 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Crown
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">
                        {isVip ? "Extend VIP Pass" : "Get VIP Pass"}
                      </span>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Free vs VIP Comparison */}
      <section className="space-y-3" aria-labelledby="vip-comparison-heading">
        <div className="flex items-center gap-2">
          <Sparkles
            className="h-4 w-4 text-blue-600 dark:text-indigo-400"
            aria-hidden="true"
          />
          <h2
            id="vip-comparison-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            Free vs. VIP
          </h2>
        </div>

        <Card className="rounded-xl border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-left">
                  <th className="px-4 py-3 font-semibold text-foreground">
                    Feature
                  </th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground text-center w-44">
                    Free
                  </th>
                  <th className="px-4 py-3 font-semibold text-blue-600 dark:text-indigo-300 text-center w-44">
                    VIP Pass
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3 text-center text-muted-foreground">
                      {renderCellValue(row.free)}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-foreground">
                      {renderCellValue(row.vip)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Past Payment Orders & Receipts */}
      <section className="space-y-3" aria-labelledby="vip-orders-heading">
        <h2
          id="vip-orders-heading"
          className="text-lg font-bold tracking-tight text-foreground"
        >
          Payment History
        </h2>
        <PaymentOrderHistoryList />
      </section>
    </div>
  );
}
