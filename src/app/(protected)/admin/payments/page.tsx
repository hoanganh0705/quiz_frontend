import { Suspense } from "react";

import { AdminPaymentsPage } from "@/features/admin/payment-admin/AdminPaymentsPage";

import { RouteGateSkeleton } from "@/components/ui/loading-states";

import { buildMetadata } from "@/shared/lib/seo";

export const metadata = buildMetadata({
  title: "Admin Payments | QuizHub",
  description: "Manage VietQR payment orders, reconciliation, and refunds.",
  path: "/admin/payments",
});

export default function AdminPaymentsRoute(): React.ReactElement {
  return (
    <Suspense fallback={<RouteGateSkeleton />}>
      <AdminPaymentsPage />
    </Suspense>
  );
}
