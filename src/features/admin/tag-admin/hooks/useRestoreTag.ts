"use client";

import { useCallback, useRef, useState } from "react";

import { getQueryClient } from "@/providers/QueryProvider";

import { ApiError } from "@/lib/api";
import { addTagAdminBreadcrumb } from "@/lib/observability/admin-telemetry";

import { restoreTag } from "@/features/admin/services/tag-admin.service";
import { TAG_KEYS } from "@/features/tags/query-keys";

import { broadcastTagAdminInvalidate } from "../cache/tag-cross-tab";
import { TAG_ADMIN_LIST_KEY } from "./useTagAdminList";

import type { TagDto } from "../tag-types";

export interface RestoreOptions {
  renamedSlug?: string;
}

export interface UseRestoreTag {
  restore: (id: string, options?: RestoreOptions) => Promise<TagDto>;
  isPending: boolean;
  error: ApiError | null;
  reset: () => void;
}

export function useRestoreTag(): UseRestoreTag {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const abortRef = useRef<(() => void) | null>(null);

  const restore = useCallback(
    async (id: string, _options?: RestoreOptions): Promise<TagDto> => {
      abortRef.current?.();
      setIsPending(true);
      setError(null);

      const start = Date.now();

      addTagAdminBreadcrumb({
        action: "tag.restore",
        route: "tag-admin.restoreTag",
        status: "started",
        durationMs: 0,
      });

      try {
        const result = await restoreTag(id);

        addTagAdminBreadcrumb({
          action: "tag.restore",
          route: "tag-admin.restoreTag",
          status: "success",
          durationMs: Date.now() - start,
          targetId: id,
        });

        const qc = getQueryClient();
        await Promise.all([
          qc.invalidateQueries({ queryKey: [TAG_ADMIN_LIST_KEY] }),
          qc.invalidateQueries({ queryKey: TAG_KEYS.all }),
        ]);

        broadcastTagAdminInvalidate("restore", id);
        setIsPending(false);
        return result;
      } catch (thrown: unknown) {
        const apiError =
          thrown instanceof ApiError ? thrown : new ApiError(thrown as never);

        addTagAdminBreadcrumb({
          action: "tag.restore",
          route: "tag-admin.restoreTag",
          status: "failure",
          durationMs: Date.now() - start,
          targetId: id,
          code: apiError.code,
          requestId: apiError.requestId,
        });

        setIsPending(false);
        setError(apiError);
        throw apiError;
      }
    },
    [],
  );

  const reset = useCallback(() => {
    abortRef.current?.();
    setError(null);
    setIsPending(false);
  }, []);

  return { restore, isPending, error, reset };
}
