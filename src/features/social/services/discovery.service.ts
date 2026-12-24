import { ApiError } from "@/lib/api";
import { socialControllerGetSearchSuggestions } from "@/lib/api/generated/hooks/social/social";

import { isSocialSearchSuggestionKind } from "@/features/social/discovery-discriminator";
import { addSocialServiceBreadcrumb } from "@/features/social/lib/social-telemetry";

import type { SocialSearchSuggestionKind } from "@/features/social/discovery-discriminator";

export interface SearchSuggestionsServiceResult {
  readonly groups: Readonly<
    Partial<Record<SocialSearchSuggestionKind, readonly string[]>>
  >;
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

export async function getSearchSuggestions(
  query: string,
  limit?: number,
): Promise<SearchSuggestionsServiceResult> {
  const start = Date.now();
  addSocialServiceBreadcrumb({
    route: "social.getSearchSuggestions",
  });
  let wire: Awaited<ReturnType<typeof socialControllerGetSearchSuggestions>>;
  try {
    wire = await socialControllerGetSearchSuggestions({
      q: query,
      limit,
    });
  } catch (err) {
    const apiErr = err as Partial<ApiError> | null;
    addSocialServiceBreadcrumb({
      route: "social.getSearchSuggestions",
      status: (apiErr as { status?: number } | null)?.status,
      durationMs: Date.now() - start,
      code: apiErr?.code,
    });
    throw err;
  }
  const envelope = requireEnvelope(
    wire,
    "Get search suggestions response missing envelope",
  );
  const rawItems: string[] = envelope?.data ?? [];

  const groupMap: Record<string, string[]> = {};
  for (const item of rawItems) {
    if (isSocialSearchSuggestionKind(item) && item !== "unsupported") {
      const bucket = groupMap[item] ?? [];
      bucket.push(item);
      groupMap[item] = bucket;
    } else {
      const bucket = groupMap["unsupported"] ?? [];
      bucket.push(item);
      groupMap["unsupported"] = bucket;
    }
  }

  const groups: SearchSuggestionsServiceResult["groups"] = Object.freeze(
    Object.fromEntries(
      Object.entries(groupMap).map(([k, v]) => [k, Object.freeze(v)]),
    ),
  );

  addSocialServiceBreadcrumb({
    route: "social.getSearchSuggestions",
    status: 200,
    durationMs: Date.now() - start,
  });
  return { groups };
}
