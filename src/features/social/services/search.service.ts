import { ApiError } from "@/lib/api";
import { socialControllerSearchUsers } from "@/lib/api/generated/hooks/social/social";

import { decodeSearchRateLimit } from "@/features/social/discovery-rate-limit";
import { addSocialServiceBreadcrumb } from "@/features/social/lib/social-telemetry";

import type { SocialListVisibility } from "@/features/social/social-list-visibility";
import type { SearchableUserDto } from "@/lib/api/generated/schemas";

export interface SearchUsersServiceResult {
  readonly items: readonly SearchableUserDto[];
  readonly total: number;

  readonly cooldownSeconds: number | null;
  readonly visibility: SocialListVisibility;
}

export interface SearchUsersPagination {
  readonly limit?: number;
}

function requireEnvelope<T>(wire: T | null | undefined, message: string): T {
  if (wire === null || wire === undefined) {
    throw ApiError.fromInput({
      status: 500,
      code: "GLOBAL_INTERNAL_ERROR",
      message,
    });
  }
  return wire;
}

function clampTotal(total: unknown): number {
  if (typeof total !== "number" || !Number.isFinite(total) || total < 0) {
    return 0;
  }
  return Math.floor(total);
}

export async function searchUsers(
  query: string,
  pagination?: SearchUsersPagination,
): Promise<SearchUsersServiceResult> {
  const start = Date.now();
  addSocialServiceBreadcrumb({
    route: "social.searchUsers",
  });

  let wire: Awaited<ReturnType<typeof socialControllerSearchUsers>>;
  try {
    wire = await socialControllerSearchUsers({
      q: query,
      limit: pagination?.limit,
    });
  } catch (err) {
    const apiErr = err as Partial<ApiError> | null;
    addSocialServiceBreadcrumb({
      route: "social.searchUsers",
      status: (apiErr as { status?: number } | null)?.status,
      durationMs: Date.now() - start,
      code: apiErr?.code,
    });
    throw err;
  }

  const envelope = requireEnvelope(
    wire,
    "Search users response missing envelope",
  );

  const items: SearchableUserDto[] = envelope?.data ?? [];

  let cooldownSeconds: number | null = null;
  const responseWithHeaders = wire as {
    headers?: Record<string, string | string[] | undefined>;
  } | null;
  if (responseWithHeaders?.headers) {
    const { cooldownSeconds: decoded } = decodeSearchRateLimit(
      responseWithHeaders.headers,
    );
    cooldownSeconds = decoded;
  }

  const rawTotal = (
    (envelope?.meta as { pagination?: { total?: unknown } } | undefined)
      ?.pagination
  )?.total;
  const total = rawTotal !== undefined ? clampTotal(rawTotal) : items.length;

  addSocialServiceBreadcrumb({
    route: "social.searchUsers",
    status: 200,
    durationMs: Date.now() - start,
  });

  return {
    items,
    total,
    cooldownSeconds,
    visibility: "visible",
  };
}
