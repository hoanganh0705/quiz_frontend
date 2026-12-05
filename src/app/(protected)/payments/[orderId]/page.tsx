import { Suspense } from "react";

import { PaymentCheckoutPage } from "@/features/payments/components/PaymentCheckoutPage";

import { RouteGateSkeleton } from "@/components/ui/loading-states";

import { buildMetadata } from "@/shared/lib/seo";

export const metadata = buildMetadata({
  title: "Checkout | QuizHub",
  description: "Complete your VietQR payment and view live coin credit status.",
  path: "/payments",
});

export default async function PaymentOrderRoute({
  params,
}: {
  params: Promise<{ orderId: string }>;
}): Promise<React.ReactElement> {
  const { orderId } = await params;

  return (
    <Suspense fallback={<RouteGateSkeleton />}>
      <PaymentCheckoutPage orderId={orderId} />
    </Suspense>
  );
}
