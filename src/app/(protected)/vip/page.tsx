import { Suspense } from "react";

import { VipPage } from "@/features/vip";

import { RouteGateSkeleton } from "@/components/ui/loading-states";

import { buildMetadata } from "@/shared/lib/seo";

import type React from "react";

export const metadata = buildMetadata({
  title: "QuizHub VIP",
  description:
    "Prepaid VIP passes for 100-player live battle rooms, unlimited bookmark collections, lifetime attempt history, and Practice Missed Questions drills.",
  path: "/vip",
});

export default function VipRoute(): React.ReactElement {
  return (
    <Suspense fallback={<RouteGateSkeleton />}>
      <VipPage />
    </Suspense>
  );
}
