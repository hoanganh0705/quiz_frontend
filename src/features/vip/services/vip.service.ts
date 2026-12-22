import { customInstance, unwrapEnvelope } from "@/lib/api";

import type { VipStatus } from "../types/vip.types";

export const VIP_QUERY_KEYS = {
  all: ["vip"] as const,
  me: () => ["vip", "me"] as const,
} as const;

export async function getMyVipStatus(): Promise<VipStatus> {
  const response = await customInstance.request<{ data?: VipStatus }>({
    method: "GET",
    url: "/api/v1/vip/me",
  });
  return unwrapEnvelope(response.data, "VIP status response missing data");
}
