"use client";

import { useEffect, useRef } from "react";

import { Trophy } from "lucide-react";

import { ConsistencyNotice } from "@/features/social/components/ConsistencyNotice";
import { FriendLeaderboardRow } from "@/features/social/components/FriendLeaderboardRow";
import { FriendLeaderboardSkeleton } from "@/features/social/components/FriendLeaderboardSkeleton";
import { useFriendLeaderboard } from "@/features/social/hooks/useFriendLeaderboard";
import { usePeriodFilter } from "@/features/social/hooks/usePeriodFilter";
import { useSocialLifecycleReset } from "@/features/social/hooks/useSocialLifecycleReset";
import { addSocialLeaderboardBreadcrumb } from "@/features/social/lib/social-telemetry";
import { mapAnalyticsPeriodToLeaderboardPeriod } from "@/features/social/types/analytics";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/loading-states/ErrorState";

import type { ReactElement } from "react";

export function FriendLeaderboardPage(): ReactElement {
  const periodFilter = usePeriodFilter();
  useSocialLifecycleReset({ periodReset: periodFilter.reset });

  const {
    entries,
    currentUserRank,
    isLoading,
    isStale,
    error,
    retry,
    hasMore,
    loadMore,
    staleness,
  } = useFriendLeaderboard(periodFilter.period);

  const prevFetchRef = useRef<{
    state: "loading" | "ready" | "error";
    period: typeof periodFilter.period;
  } | null>(null);
  useEffect(() => {
    const next: "loading" | "ready" | "error" =
      error !== null && entries.length === 0
        ? "error"
        : entries.length > 0
          ? "ready"
          : "loading";
    if (
      prevFetchRef.current?.state === next &&
      prevFetchRef.current.period === periodFilter.period
    ) {
      return;
    }
    prevFetchRef.current = { state: next, period: periodFilter.period };
    addSocialLeaderboardBreadcrumb({
      offset: 0,
      limit: entries.length,
      total: entries.length,
      period: mapAnalyticsPeriodToLeaderboardPeriod(periodFilter.period),
      status: error !== null ? error.status : 200,
      code: error !== null ? error.code : undefined,
    });
  }, [entries, error, periodFilter.period]);

  if (isLoading && entries.length === 0) {
    return (
      <section
        data-testid="friend-leaderboard-page-loading"
        aria-label="Friend leaderboard"
        className="flex flex-col gap-3 p-6"
      >
        <h1 className="text-xl font-semibold">Friend leaderboard</h1>
        <FriendLeaderboardSkeleton />
      </section>
    );
  }

  if (
    error !== null &&
    entries.length === 0 &&
    error.code !== "SOCIAL_FRIEND_LIST_FORBIDDEN"
  ) {
    return (
      <section
        data-testid="friend-leaderboard-page-error"
        aria-label="Friend leaderboard"
        className="flex flex-col gap-3 p-6"
      >
        <h1 className="text-xl font-semibold">Friend leaderboard</h1>
        <div
          role="alert"
          aria-live="assertive"
          data-testid="analytics-error"
          data-stale={isStale ? "true" : "false"}
        >
          {isStale && (
            <p
              data-testid="analytics-error-stale-marker"
              className="mb-2 text-center text-xs uppercase tracking-wide text-muted-foreground"
            >
              This update failed in the background
            </p>
          )}
          <ErrorState
            error={error}
            onRetry={() => {
              retry();
            }}
            retryText="Try again"
          />
        </div>
      </section>
    );
  }

  if (entries.length === 0) {
    return (
      <section
        data-testid="friend-leaderboard-page-empty"
        aria-label="Friend leaderboard"
        className="flex flex-col gap-3 p-6"
      >
        <h1 className="text-xl font-semibold">Friend leaderboard</h1>
        <EmptyState
          icon={Trophy}
          title="Nothing to show"
          description="Once you have friends with activity, the leaderboard will populate here."
          data-testid="analytics-empty-leaderboard"
          size="sm"
        />
      </section>
    );
  }

  return (
    <section
      data-testid="friend-leaderboard-page"
      data-is-stale={isStale ? "true" : "false"}
      data-period={periodFilter.period}
      aria-label="Friend leaderboard"
      className="flex flex-col gap-3 p-6"
    >
      <h1 className="text-xl font-semibold">Friend leaderboard</h1>
      {staleness !== "fresh" ? (
        <ConsistencyNotice staleness={staleness} />
      ) : null}
      {currentUserRank != null ? (
        <div
          data-testid="friend-leaderboard-viewer-rank"
          className="rounded-md border border-primary/40 bg-primary/5 px-3 py-2 text-sm"
          aria-label="Your rank on this leaderboard"
        >
          <span className="font-semibold">Your rank:</span>{" "}
          <span className="tabular-nums">#{currentUserRank.rank}</span>{" "}
          <span className="text-foreground-secondary">
            ({currentUserRank.xp.toLocaleString()} XP)
          </span>
        </div>
      ) : null}
      <ul data-testid="friend-leaderboard-list" className="flex flex-col gap-1">
        {entries.map((entry) => {
          const key = `${entry.userId}-${entry.rank}`;
          return (
            <li key={key}>
              <FriendLeaderboardRow
                entry={entry}
                period={periodFilter.period}
              />
            </li>
          );
        })}
      </ul>
      {hasMore ? (
        <button
          type="button"
          onClick={() => {
            loadMore();
          }}
          data-testid="friend-leaderboard-page-load-more"
          className="self-start rounded-md border border-border bg-background px-3 py-1 text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Load more
        </button>
      ) : null}
    </section>
  );
}
