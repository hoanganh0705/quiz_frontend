"use client";

import { useCallback, useState } from "react";

import { RefreshCw } from "lucide-react";

import { pushErrorToast } from "@/lib/toast";
import { getQueryClient } from "@/providers/QueryProvider";
import { useToast } from "@/providers/ToastProvider";

import { QUIZ_KEYS } from "@/features/quizzes/query-keys";
import { refreshHomeBundle } from "@/features/quizzes/services/quizzes.service";

import { Button } from "@/components/ui/Button";

import type { FeaturedRefreshHandle } from "@/features/quizzes/services/quizzes.service";

export function HomeFeaturedRefreshButton({
  onRefreshed,
  className,
}: {
  onRefreshed?: FeaturedRefreshHandle;
  className?: string;
}) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const toast = useToast();

  const handleClick = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const data = await refreshHomeBundle();
      getQueryClient().setQueryData(QUIZ_KEYS.homeBundle(), data);
      onRefreshed?.(data);
      toast.success(
        "Featured quizzes updated",
        "Showing the latest featured picks.",
      );
    } catch (err) {
      pushErrorToast(toast, err, "Couldn't refresh featured quizzes");
    } finally {
      setIsRefreshing(false);
    }
  }, [onRefreshed, toast]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        void handleClick();
      }}
      disabled={isRefreshing}
      aria-label="Refresh featured quizzes"
      data-testid="home-featured-rail-refresh"
      className={className}
    >
      <RefreshCw
        className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
        aria-hidden="true"
      />
      <span className="ml-2">{isRefreshing ? "Refreshing…" : "Refresh"}</span>
    </Button>
  );
}
